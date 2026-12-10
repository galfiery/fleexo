import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/users.entity';
import { EntityManager, IsNull, Repository } from 'typeorm';
import bcrypt from 'bcrypt';
import { UserMapper } from './mappers/user.mapper';
import { UserDetail } from './dto/user.dto';
import { SubscriptionPlan } from '../subscriptions/dto/subscription.dto';
import { CurrenciesService } from '../currencies/currencies.service';
import { isDuplicateKeyError } from '../../common/database-errors';

/** The User columns holding a Google/Apple account id (the token's `sub`). */
export type SocialIdField = 'googleId' | 'appleId';

/**
 * A new account: from a verified registration form (with a password) or
 * from a verified Google/Apple identity (with its id and no password).
 */
export interface NewUser {
  firstName: string;
  lastName: string;
  email: string;
  password: string | null;
  googleId?: string | null;
  appleId?: string | null;
}

/**
 * An account just created, with the `token_version` the database gave it:
 * what its first access token is signed with.
 */
export interface CreatedUser {
  user: UserDetail;
  tokenVersion: number;
}

@Injectable()
export class UsersService {
  private static readonly BCRYPT_SALT_ROUNDS = 10;

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly currenciesService: CurrenciesService,
  ) {}

  async createUser(
    userPayload: NewUser,
    manager: EntityManager,
  ): Promise<CreatedUser> {
    await this.validateUserDoesNotExist(userPayload.email, manager);

    const hashedPassword = userPayload.password
      ? await this.hashPassword(userPayload.password)
      : null;

    const createdUser = await this.saveNewUser(
      userPayload,
      hashedPassword,
      manager,
    );

    // save() reads the columns with a default back from the row it inserted,
    // token_version included.
    return {
      user: UserMapper.toUserDetail(createdUser, SubscriptionPlan.STANDARD),
      tokenVersion: createdUser.tokenVersion,
    };
  }

  /**
   * Sets a new password and revokes every access token issued before: the
   * same UPDATE increments `token_version`, so no token can outlive the
   * password it was signed under (see JwtStrategy).
   *
   * Returns the new version, to sign a token that stays valid, or null if
   * the user doesn't exist. It is read back in the same transaction: the
   * UPDATE locks the row until the commit, so a concurrent reset cannot
   * slip in a later version between the two.
   */
  async updateUserPassword(
    userId: string,
    newPassword: string,
  ): Promise<number | null> {
    const hashedPassword = await this.hashPassword(newPassword);

    return this.usersRepository.manager.transaction(async (manager) => {
      const result = await manager.update(
        User,
        { id: userId },
        {
          password: hashedPassword,
          tokenVersion: () => 'token_version + 1',
        },
      );
      if (!result.affected) return null;

      const user = await manager.findOne(User, {
        select: { id: true, tokenVersion: true },
        where: { id: userId },
      });
      return user ? user.tokenVersion : null;
    });
  }

  /**
   * Called on every app open (see UsersController) so `app_version`
   * always reflects the client the user is currently running. Bypasses
   * updateProfile, as this isn't a profile edit: no lookup before or after
   * the write. `updated_at` still changes, though: TypeORM's update sets the
   * entity's @UpdateDateColumn unless it is among the values.
   */
  async updateAppVersion(userId: string, appVersion: string): Promise<boolean> {
    this.validateUserId(userId);

    if (!appVersion?.trim()) {
      throw new BadRequestException('App version is required');
    }

    const result = await this.usersRepository.update(
      { id: userId },
      { appVersion },
    );

    return result.affected ? true : false;
  }

  async getUserDetailById(
    userId: string,
    plan: SubscriptionPlan,
  ): Promise<UserDetail> {
    this.validateUserId(userId);

    const user = await this.findById(userId);
    if (!user) throw new NotFoundException(`User with ID ${userId} not found`);

    return UserMapper.toUserDetail(user, plan);
  }

  async updateProfile(
    userId: string,
    payload: {
      firstName?: string;
      lastName?: string;
      alias?: string;
      currencyId?: string;
    },
  ): Promise<User> {
    this.validateUserId(userId);

    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const updateData = this.buildUpdateData(payload);

    if (Object.keys(updateData).length === 0) {
      return user;
    }

    await this.usersRepository.update({ id: userId }, updateData);

    return this.findByIdWithRelations(userId);
  }

  async findByUsername(email: string): Promise<User | null> {
    if (!email) return null;

    return this.usersRepository.findOne({
      where: { email },
      relations: ['currency'],
    });
  }

  /**
   * The account linked to this Google/Apple identity. Like the email, the
   * column ignores case and accents: only an exact match is returned.
   */
  async findBySocialId(
    provider: SocialIdField,
    providerId: string,
  ): Promise<User | null> {
    if (!providerId) return null;

    const user = await this.usersRepository.findOne({
      where:
        provider === 'googleId'
          ? { googleId: providerId }
          : { appleId: providerId },
      relations: ['currency'],
    });

    return user?.[provider] === providerId ? user : null;
  }

  /**
   * Links a Google/Apple identity to an account not yet linked to that
   * provider. A single conditional UPDATE, so two concurrent sign-ins cannot
   * overwrite each other: returns false, changing nothing, if the account got
   * linked meanwhile or the identity already belongs to another account.
   *
   * Provider ids are set only here and at sign-up, never by a profile edit.
   */
  async linkSocialAccount(
    userId: string,
    provider: SocialIdField,
    providerId: string,
  ): Promise<boolean> {
    this.validateUserId(userId);
    if (!providerId) return false;

    try {
      const { affected } =
        provider === 'googleId'
          ? await this.usersRepository.update(
              { id: userId, googleId: IsNull() },
              { googleId: providerId },
            )
          : await this.usersRepository.update(
              { id: userId, appleId: IsNull() },
              { appleId: providerId },
            );
      return !!affected;
    } catch (err) {
      // users_google_id_unique / users_apple_id_unique
      if (isDuplicateKeyError(err)) return false;
      throw err;
    }
  }

  async findById(id: string): Promise<User | null> {
    if (!id) return null;

    return this.usersRepository.findOne({
      where: { id },
      relations: ['currency'],
    });
  }

  /**
   * The `token_version` of an active user, or null if the account is gone or
   * deactivated: what JwtStrategy checks a token against, in one query.
   */
  async getActiveTokenVersion(id: string): Promise<number | null> {
    if (!id) return null;

    const user = await this.usersRepository.findOne({
      select: { id: true, tokenVersion: true },
      where: { id, isActive: true },
    });
    return user ? user.tokenVersion : null;
  }

  async findByIds(ids: string[]): Promise<User[]> {
    if (!ids || ids.length === 0) return [];

    return this.usersRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.currency', 'currency')
      .where('user.id IN (:...ids)', { ids })
      .getMany();
  }

  async validateUserDoesNotExist(
    email: string,
    manager: EntityManager,
  ): Promise<void> {
    if (!email?.trim()) {
      throw new BadRequestException('Email is required');
    }

    const existingUser = await manager.findOne(User, {
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException(`User with email ${email} already exists`);
    }
  }

  private validateUserId(userId: string): void {
    if (!userId?.trim()) {
      throw new BadRequestException('User ID is required');
    }
  }

  private async hashPassword(password: string): Promise<string> {
    if (!password) {
      throw new BadRequestException('Password is required');
    }

    return bcrypt.hash(password, UsersService.BCRYPT_SALT_ROUNDS);
  }

  private async saveNewUser(
    user: NewUser,
    hashedPassword: string | null,
    manager: EntityManager,
  ): Promise<User> {
    const defaultCurrency = await this.currenciesService.getByCode('EUR');

    if (!defaultCurrency) {
      throw new NotFoundException(`Default currency ${'EUR'} not found`);
    }

    const now = new Date();
    // Explicit allowlist, never `...user`: the registration body reaches
    // this point, and an `id` in it would make save() UPDATE that existing
    // account (email and password included) instead of inserting one.
    const newUser = manager.create(User, {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email.toLowerCase(),
      googleId: user.googleId ?? null,
      appleId: user.appleId ?? null,
      password: hashedPassword ?? undefined,
      currencyId: defaultCurrency.id,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return manager.save(User, newUser);
  }

  private buildUpdateData(payload: {
    firstName?: string;
    lastName?: string;
    alias?: string;
    currencyId?: string;
  }): Record<string, any> {
    const updateData: Record<string, any> = {
      updatedAt: new Date(),
    };

    if (payload.firstName !== undefined) {
      updateData.firstName = payload.firstName;
    }
    if (payload.lastName !== undefined) {
      updateData.lastName = payload.lastName;
    }
    if (payload.alias !== undefined) {
      updateData.alias = payload.alias;
    }
    if (payload.currencyId !== undefined) {
      updateData.currencyId = payload.currencyId;
    }

    // Rimuovi updatedAt se non ci sono altri campi da aggiornare
    if (Object.keys(updateData).length === 1) {
      delete updateData.updatedAt;
    }

    return updateData;
  }

  private async findByIdWithRelations(userId: string): Promise<User> {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.currency', 'currency')
      .where('user.id = :userId', { userId })
      .getOne();

    if (!user) {
      throw new NotFoundException(
        `User with ID ${userId} not found after update`,
      );
    }

    return user;
  }
}
