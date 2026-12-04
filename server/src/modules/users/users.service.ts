import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/users.entity';
import { EntityManager, Repository } from 'typeorm';
import bcrypt from 'bcrypt';
import { UserMapper } from './mappers/user.mapper';
import {
  AppleRegisterDto,
  GoogleRegisterDto,
  RegisterRequestDto,
} from '../auth/dto/auth.dto';
import { UserDetail } from './dto/user.dto';
import { SubscriptionPlan } from '../subscriptions/dto/subscription.dto';
import { CurrenciesService } from '../currencies/currencies.service';

/** The User columns holding a Google/Apple account id (the token's `sub`). */
export type SocialIdField = 'googleId' | 'appleId';

@Injectable()
export class UsersService {
  private static readonly BCRYPT_SALT_ROUNDS = 10;

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly currenciesService: CurrenciesService,
  ) {}

  async createUser(
    userPayload: RegisterRequestDto | GoogleRegisterDto | AppleRegisterDto,
    manager: EntityManager,
  ): Promise<UserDetail> {
    await this.validateUserDoesNotExist(userPayload.email, manager);

    const hashedPassword = userPayload.password
      ? await this.hashPassword(userPayload.password)
      : null;

    const createdUser = await this.saveNewUser(
      userPayload,
      hashedPassword,
      manager,
    );

    return UserMapper.toUserDetail(createdUser, SubscriptionPlan.STANDARD);
  }

  async updateUserPassword(
    userId: string,
    newPassword: string,
  ): Promise<boolean> {
    const hashedPassword = await this.hashPassword(newPassword);
    const result = await this.usersRepository.update(
      { id: userId },
      { password: hashedPassword },
    );

    return result.affected ? true : false;
  }

  /**
   * Called on every app open (see UsersController) so `app_version`
   * always reflects the client the user is currently running. Deliberately
   * bypasses updateProfile/buildUpdateData: this isn't a profile edit, so
   * it must not touch `updated_at`.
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
      googleId?: string;
      appleId?: string;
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

  async findById(id: string): Promise<User | null> {
    if (!id) return null;

    return this.usersRepository.findOne({
      where: { id },
      relations: ['currency'],
    });
  }

  async isActiveUser(id: string): Promise<boolean> {
    if (!id) return false;

    return this.usersRepository.exists({ where: { id, isActive: true } });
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
    user: RegisterRequestDto | GoogleRegisterDto | AppleRegisterDto,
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
      googleId: 'googleId' in user ? user.googleId : null,
      appleId: 'appleId' in user ? user.appleId : null,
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
    googleId?: string;
    appleId?: string;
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

    if (payload.googleId !== undefined) {
      updateData.googleId = payload.googleId;
    }
    if (payload.appleId !== undefined) {
      updateData.appleId = payload.appleId;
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
