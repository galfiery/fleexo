import { Injectable, UnauthorizedException } from '@nestjs/common';
import { SocialIdField, UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import {
  ChangePasswordDto,
  LoginResponseDto,
  RegisterRequestDto,
  RegisterResponseDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import bcrypt from 'bcrypt';
import { randomInt } from 'node:crypto';
import { UserMapper } from '../users/mappers/user.mapper';
import { User } from '../users/entities/users.entity';
import { getResetPasswordLink } from './links';
import { deleteAccountData } from './account-deletion';
import { UserDetail } from '../users/dto/user.dto';
import { v4 as uuidv4 } from 'uuid';
import { WalletsService } from '../wallets/wallets.service';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { MailService } from '../mail/mail.service';
import { OAuth2Client } from 'google-auth-library';
import { EmailVerificationToken } from './entities/email-verification-token.entity';
import appleSignin from 'apple-signin-auth';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { isDuplicateKeyError } from '../../common/database-errors';

const googleClient = new OAuth2Client(
  '776169445798-smdn48h9tvefcvvmjktu7i5ci5v127u5.apps.googleusercontent.com',
);

const MAX_VERIFICATION_ATTEMPTS = 5;

function normalizeEmail(email: unknown): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(PasswordResetToken)
    private readonly resetTokenRepo: Repository<PasswordResetToken>,
    @InjectRepository(EmailVerificationToken)
    private readonly emailVerificationRepo: Repository<EmailVerificationToken>,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly walletsService: WalletsService,
    private readonly dataSource: DataSource,
    private readonly mailService: MailService,
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  async login(username: string, password: string): Promise<LoginResponseDto> {
    const user: UserDetail = await this.validateUser(username, password);
    const accessToken: string = this.generateAccessToken(user);
    return { accessToken, user } as LoginResponseDto;
  }

  async appleLogin(
    identityToken: string,
    firstName?: string,
    lastName?: string,
  ) {
    const appleUser = await appleSignin.verifyIdToken(identityToken, {
      audience: 'com.unrealfarm.fleexo',
      ignoreExpiration: false,
    });

    const invalid = () => new UnauthorizedException('Invalid Apple token.');

    // Apple sends email_verified as a boolean or as the string 'true'.
    const emailVerified = String(appleUser.email_verified) === 'true';
    const email = normalizeEmail(appleUser.email);
    const appleId = appleUser.sub;
    if (!email || !emailVerified || !appleId) throw invalid();

    const rawUser = await this.findOrLinkSocialAccount(
      email,
      'appleId',
      appleId,
      invalid,
    );
    let user: UserDetail;

    if (!rawUser) {
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        user = await this.usersService.createUser(
          {
            email,
            firstName: firstName ?? '',
            lastName: lastName ?? '',
            appleId,
            password: null,
          },
          queryRunner.manager,
        );

        await this.walletsService.createWallet(
          { title: 'My wallet', ownerId: user.id, isDefault: true },
          queryRunner.manager,
        );

        await queryRunner.commitTransaction();
      } catch (err) {
        await queryRunner.rollbackTransaction();
        // A concurrent sign-in with the same identity created it first.
        throw isDuplicateKeyError(err) ? invalid() : err;
      } finally {
        await queryRunner.release();
      }
    } else {
      const plan = await this.subscriptionsService.getCurrentPlan(rawUser.id);
      user = UserMapper.toUserDetail(rawUser, plan);
    }

    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });
    return { accessToken, user };
  }

  async googleLogin(idToken: string) {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: [
        '776169445798-smdn48h9tvefcvvmjktu7i5ci5v127u5.apps.googleusercontent.com', // web
        '776169445798-9leaa95b80k7smna13k75aq3rmvn8h5l.apps.googleusercontent.com', // android
        '776169445798-bhd0vocse457kskcu5k4124q3nl932fo.apps.googleusercontent.com', // ios
      ],
    });

    const invalid = () => new UnauthorizedException('Invalid Google token.');

    // A Google account can carry an address its owner never proved to own:
    // without email_verified, anyone could sign into the Fleexo account
    // registered with that address.
    const payload = ticket.getPayload();
    const email = normalizeEmail(payload?.email);
    const googleId = payload?.sub;
    if (!payload || !email || payload.email_verified !== true || !googleId)
      throw invalid();

    const { given_name, family_name } = payload;

    const rawUser = await this.findOrLinkSocialAccount(
      email,
      'googleId',
      googleId,
      invalid,
    );
    let user: UserDetail;

    if (!rawUser) {
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        user = await this.usersService.createUser(
          {
            email,
            firstName: given_name ?? '',
            lastName: family_name ?? '',
            googleId,
            password: null,
          },
          queryRunner.manager,
        );

        await this.walletsService.createWallet(
          { title: 'My wallet', ownerId: user.id, isDefault: true },
          queryRunner.manager,
        );

        await queryRunner.commitTransaction();
      } catch (err) {
        await queryRunner.rollbackTransaction();
        // A concurrent sign-in with the same identity created it first.
        throw isDuplicateKeyError(err) ? invalid() : err;
      } finally {
        await queryRunner.release();
      }
    } else {
      const plan = await this.subscriptionsService.getCurrentPlan(rawUser.id);
      user = UserMapper.toUserDetail(rawUser, plan);
    }

    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });
    return { accessToken, user };
  }

  /**
   * The existing account a verified Google/Apple sign-in may enter, linked to
   * that identity, or null if there is none yet.
   *
   * The account already linked to this identity comes first, whatever its
   * address: the provider's address can change, its `sub` never does.
   * Otherwise the account registered with that address, which gets linked:
   * the database ignores case and accents, so only the exact address counts,
   * and an account linked to another identity of the same provider is never
   * entered.
   */
  private async findOrLinkSocialAccount(
    email: string,
    provider: SocialIdField,
    providerId: string,
    invalid: () => UnauthorizedException,
  ): Promise<User | null> {
    const linked = await this.usersService.findBySocialId(provider, providerId);
    if (linked) return linked;

    const user = await this.usersService.findByUsername(email);
    if (!user) return null;

    if (normalizeEmail(user.email) !== email) throw invalid();

    // Not found by this id above, so any linked id is someone else's.
    if (user[provider]) throw invalid();

    const linkedHere = await this.usersService.linkSocialAccount(
      user.id,
      provider,
      providerId,
    );
    if (!linkedHere) {
      // A concurrent request linked first: fine only if it linked this same
      // identity to this same account.
      const linkedNow = await this.usersService.findBySocialId(
        provider,
        providerId,
      );
      if (linkedNow?.id !== user.id) throw invalid();
      return linkedNow;
    }

    user[provider] = providerId;
    return user;
  }

  async deleteAccount(userId: string): Promise<void> {
    await this.dataSource.transaction((manager) =>
      deleteAccountData(manager, userId),
    );
  }

  /** Doesn't check the email: only reachable once the code has been verified. */
  private async register(
    payload: RegisterRequestDto,
  ): Promise<RegisterResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      payload.firstName = payload.firstName
        .trim()
        .toLowerCase()
        .replace(/^./, (c) => c.toUpperCase());
      payload.lastName = payload.lastName
        .trim()
        .toLowerCase()
        .replace(/^./, (c) => c.toUpperCase());
      payload.email = payload.email.trim().toLowerCase();

      // Social ids are only ever set from a verified Google/Apple token
      // (see googleLogin/appleLogin), never from a registration body.
      const user = await this.usersService.createUser(
        {
          firstName: payload.firstName,
          lastName: payload.lastName,
          email: payload.email,
          password: payload.password,
          googleId: null,
          appleId: null,
        },
        queryRunner.manager,
      );

      await this.walletsService.createWallet(
        { title: 'My wallet', ownerId: user.id, isDefault: true },
        queryRunner.manager,
      );

      await queryRunner.commitTransaction();

      const accessToken = this.jwtService.sign({
        sub: user.id,
        email: user.email,
      });
      return { accessToken, user };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async sendVerificationEmail(payload: RegisterRequestDto): Promise<boolean> {
    payload.email = payload.email.trim().toLowerCase();

    await this.emailVerificationRepo.delete({ email: payload.email });

    const token = randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.emailVerificationRepo.save({
      id: uuidv4(),
      email: payload.email,
      token,
      expiresAt,
      createdAt: new Date(),
    });

    return await this.mailService.sendVerificationEmail(payload.email, token);
  }

  async verifyEmailAndRegister(
    token: string,
    payload: RegisterRequestDto,
  ): Promise<RegisterResponseDto> {
    const invalid = () =>
      new UnauthorizedException('Invalid or expired verification token.');

    // TypeORM drops undefined/null from `where`, so without these checks a
    // missing email would match any pending verification.
    const code = typeof token === 'string' ? token.trim() : '';
    const email =
      typeof payload?.email === 'string'
        ? payload.email.trim().toLowerCase()
        : '';
    if (!code || !email) throw invalid();

    // The database ignores accents, so it also returns look-alike addresses
    // (exämple.com for example.com): the exact match has to be made here.
    const candidates = await this.emailVerificationRepo.find({
      where: { email },
      order: { createdAt: 'DESC' },
    });
    const record = candidates.find((candidate) => candidate.email === email);
    if (!record || record.expiresAt < new Date()) throw invalid();

    // Counted before comparing, in one statement, so parallel requests
    // can't get extra guesses.
    const attempt = await this.emailVerificationRepo
      .createQueryBuilder()
      .update()
      .set({ attempts: () => 'attempts + 1' })
      .where('id = :id AND attempts < :max', {
        id: record.id,
        max: MAX_VERIFICATION_ATTEMPTS,
      })
      .execute();
    if (!attempt.affected || record.token !== code) throw invalid();

    const result = await this.register(payload);

    await this.emailVerificationRepo.delete({ email });

    return result;
  }

  async forgotPassword(email: string): Promise<boolean> {
    const user = await this.usersService.findByUsername(email);
    if (!user) return false;

    await this.resetTokenRepo.update(
      { userId: user.id, used: false },
      { used: true },
    );

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.resetTokenRepo.save({
      userId: user.id,
      token,
      expiresAt,
      used: false,
      createdAt: new Date(),
    });

    const resetLink = getResetPasswordLink(token);

    return await this.mailService.sendPasswordResetEmail(
      user.email,
      user.firstName,
      resetLink,
    );
  }

  async resetPassword(dto: ResetPasswordDto): Promise<boolean> {
    // TypeORM drops undefined/null from `where`, so without this check a
    // missing token would match any unused reset token, of any user.
    if (typeof dto?.token !== 'string' || !dto.token.trim()) return false;

    const resetToken = await this.resetTokenRepo.findOne({
      where: { token: dto.token, used: false },
    });

    if (!resetToken) return false;
    if (resetToken.expiresAt < new Date()) return false;

    const updated = await this.usersService.updateUserPassword(
      resetToken.userId,
      dto.newPassword,
    );
    if (!updated) return false;

    await this.resetTokenRepo.update({ id: resetToken.id }, { used: true });

    const user = await this.usersService.findById(resetToken.userId);
    if (user) {
      await this.mailService.sendPasswordChangedNotification(
        user.email,
        user.firstName,
      );
    }

    return true;
  }

  async changePassword(
    user: User,
    payload: ChangePasswordDto,
  ): Promise<boolean> {
    const userFound = await this.usersService.findById(user.id);
    if (!userFound) return false;
    const valid = await bcrypt.compare(
      payload.currentPassword,
      userFound.password,
    );
    if (!valid) return false;
    return await this.usersService.updateUserPassword(
      user.id,
      payload.newPassword,
    );
  }

  private generateAccessToken(user: UserDetail): string {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });
  }

  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByUsername(email);

    if (!user) throw new UnauthorizedException('Invalid credentials.');

    if (!user.password) {
      if (user.googleId) {
        throw new UnauthorizedException(
          'This account uses Google Sign-In. Please continue with Google.',
        );
      }
      if (user.appleId) {
        throw new UnauthorizedException(
          'This account uses Apple Sign-In. Please continue with Apple.',
        );
      }
      throw new UnauthorizedException(
        'This account uses social login. Please continue with the appropriate provider.',
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials.');

    const plan = await this.subscriptionsService.getCurrentPlan(user.id);
    return UserMapper.toUserDetail(user, plan);
  }
}
