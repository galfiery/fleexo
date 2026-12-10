import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  CreatedUser,
  SocialIdField,
  UsersService,
} from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import {
  ChangePasswordResponseDto,
  LoginResponseDto,
  RegisterResponseDto,
} from './dto/auth.dto';
import {
  AUTH_ERROR_CODES,
  type AuthErrorCode,
  type ChangePasswordInput,
  type RegisterInput,
  type ResetPasswordInput,
} from '@fleexo/shared';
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
import { isLookupKey } from '../../common/lookup-key';
import { createJwtPayload } from './jwt-payload';

const googleClient = new OAuth2Client(
  '776169445798-smdn48h9tvefcvvmjktu7i5ci5v127u5.apps.googleusercontent.com',
);

const MAX_VERIFICATION_ATTEMPTS = 5;

/** A 400 whose `code` the app shows its own message for. */
function authError(code: AuthErrorCode, message: string) {
  return new BadRequestException({ statusCode: 400, message, code });
}

const invalidResetToken = () =>
  authError(
    AUTH_ERROR_CODES.invalidResetToken,
    'The reset link is invalid or expired.',
  );

/** For an email from a Google/Apple token, which no request schema checks. */
function normalizeEmail(email: unknown): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/** "mARIO" → "Mario": how names from the registration form are stored. */
const capitalize = (name: string): string =>
  name.toLowerCase().replace(/^./, (c) => c.toUpperCase());

const PROVIDER_NAMES: Record<SocialIdField, string> = {
  googleId: 'Google',
  appleId: 'Apple',
};

/**
 * What a Google/Apple token says about its user, once its signature and
 * audience are verified. Claims are unknown: a token may lack any of them.
 */
interface SocialIdentity {
  provider: SocialIdField;
  /** The token's `sub`. */
  providerId: unknown;
  email: unknown;
  emailVerified: boolean;
  firstName?: unknown;
  lastName?: unknown;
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
    const account = await this.validateUser(username, password);
    return this.sessionFor(account);
  }

  /**
   * The session of an existing account: its details with its current plan,
   * and a token signed with its `token_version`.
   */
  private async sessionFor(account: User): Promise<LoginResponseDto> {
    const plan = await this.subscriptionsService.getCurrentPlan(account.id);
    return this.sessionForNew({
      user: UserMapper.toUserDetail(account, plan),
      tokenVersion: account.tokenVersion,
    });
  }

  /** The session of an account just created, as createUser returned it. */
  private sessionForNew({ user, tokenVersion }: CreatedUser): LoginResponseDto {
    return { accessToken: this.generateAccessToken(user, tokenVersion), user };
  }

  async appleLogin(
    identityToken: string,
    firstName?: string,
    lastName?: string,
  ): Promise<LoginResponseDto> {
    const appleUser = await appleSignin.verifyIdToken(identityToken, {
      audience: 'com.unrealfarm.fleexo',
      ignoreExpiration: false,
    });

    return this.socialLogin({
      provider: 'appleId',
      providerId: appleUser.sub,
      email: appleUser.email,
      // Apple sends email_verified as a boolean or as the string 'true'.
      emailVerified: String(appleUser.email_verified) === 'true',
      // Apple gives them to the app only on the first authorization.
      firstName,
      lastName,
    });
  }

  async googleLogin(idToken: string): Promise<LoginResponseDto> {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: [
        '776169445798-smdn48h9tvefcvvmjktu7i5ci5v127u5.apps.googleusercontent.com', // web
        '776169445798-9leaa95b80k7smna13k75aq3rmvn8h5l.apps.googleusercontent.com', // android
        '776169445798-bhd0vocse457kskcu5k4124q3nl932fo.apps.googleusercontent.com', // ios
      ],
    });
    const payload = ticket.getPayload();

    return this.socialLogin({
      provider: 'googleId',
      providerId: payload?.sub,
      email: payload?.email,
      emailVerified: payload?.email_verified === true,
      firstName: payload?.given_name,
      lastName: payload?.family_name,
    });
  }

  /**
   * Signs a verified Google/Apple identity into its Fleexo account, creating
   * one (with a default wallet) the first time.
   *
   * A provider account can carry an address its owner never proved to own:
   * without a verified email, anyone could sign into the Fleexo account
   * registered with that address.
   */
  private async socialLogin(
    identity: SocialIdentity,
  ): Promise<LoginResponseDto> {
    const { provider } = identity;
    const email = normalizeEmail(identity.email);
    const providerId =
      typeof identity.providerId === 'string' ? identity.providerId : '';
    if (!email || !identity.emailVerified || !providerId) {
      throw new UnauthorizedException(
        `Invalid ${PROVIDER_NAMES[provider]} token.`,
      );
    }

    const account = await this.findOrLinkSocialAccount(
      provider,
      providerId,
      email,
    );
    if (account) return this.sessionFor(account);

    const created = await this.createSocialAccount(
      provider,
      providerId,
      email,
      identity.firstName,
      identity.lastName,
    );
    return this.sessionForNew(created);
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
    provider: SocialIdField,
    providerId: string,
    email: string,
  ): Promise<User | null> {
    const linked = await this.usersService.findBySocialId(provider, providerId);
    if (linked) return linked;

    const user = await this.usersService.findByUsername(email);
    if (!user) return null;

    const name = PROVIDER_NAMES[provider];
    if (normalizeEmail(user.email) !== email) {
      throw new UnauthorizedException(
        `An account with a similar email address already exists: this ${name} account cannot sign into it.`,
      );
    }

    const linkedElsewhere = () =>
      new UnauthorizedException(
        `This email address belongs to an account linked to a different ${name} account.`,
      );

    // Not found by this id above, so any linked id is someone else's.
    if (user[provider]) throw linkedElsewhere();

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
      if (linkedNow?.id !== user.id) throw linkedElsewhere();
      return linkedNow;
    }

    user[provider] = providerId;
    return user;
  }

  /** A new account for a Google/Apple identity, with its default wallet. */
  private async createSocialAccount(
    provider: SocialIdField,
    providerId: string,
    email: string,
    firstName: unknown,
    lastName: unknown,
  ): Promise<CreatedUser> {
    const base = {
      email,
      firstName: typeof firstName === 'string' ? firstName : '',
      lastName: typeof lastName === 'string' ? lastName : '',
      password: null,
    };
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const created = await this.usersService.createUser(
        provider === 'googleId'
          ? { ...base, googleId: providerId }
          : { ...base, appleId: providerId },
        queryRunner.manager,
      );

      await this.walletsService.createWallet(
        { title: 'My wallet', ownerId: created.user.id, isDefault: true },
        queryRunner.manager,
      );

      await queryRunner.commitTransaction();
      return created;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      // A concurrent sign-in with the same identity created it first: this
      // one finds it if tried again.
      if (isDuplicateKeyError(err)) {
        throw new UnauthorizedException('Sign-in failed, please try again.');
      }
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async deleteAccount(userId: string): Promise<void> {
    await this.dataSource.transaction((manager) =>
      deleteAccountData(manager, userId),
    );
  }

  /** Doesn't check the email: only reachable once the code has been verified. */
  private async register(payload: RegisterInput): Promise<RegisterResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // registerSchema already trimmed the names and normalized the email.
      // Social ids are only ever set from a verified Google/Apple token
      // (see googleLogin/appleLogin), never from a registration body.
      const created = await this.usersService.createUser(
        {
          firstName: capitalize(payload.firstName),
          lastName: capitalize(payload.lastName),
          email: payload.email,
          password: payload.password,
          googleId: null,
          appleId: null,
        },
        queryRunner.manager,
      );

      await this.walletsService.createWallet(
        { title: 'My wallet', ownerId: created.user.id, isDefault: true },
        queryRunner.manager,
      );

      await queryRunner.commitTransaction();
      return this.sessionForNew(created);
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  /** `payload.email` comes normalized by registerSchema. */
  async sendVerificationEmail(payload: RegisterInput): Promise<boolean> {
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
    payload: RegisterInput,
  ): Promise<RegisterResponseDto> {
    const invalid = () =>
      new UnauthorizedException('Invalid or expired verification token.');

    // verifyRegistrationSchema trimmed the code and normalized the email;
    // only their presence is checked again, as they key the lookup.
    if (!isLookupKey(token) || !isLookupKey(payload?.email)) throw invalid();
    const { email } = payload;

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
    if (!attempt.affected || record.token !== token) throw invalid();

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

  /**
   * Answers `true`, not an empty body: app versions already in the stores
   * read a falsy answer as an invalid link. A link that is unknown, used or
   * expired answers 400 INVALID_RESET_TOKEN.
   */
  async resetPassword(dto: ResetPasswordInput): Promise<true> {
    // Without it, a missing token would match any unused reset token.
    if (!isLookupKey(dto?.token)) throw invalidResetToken();

    const resetToken = await this.resetTokenRepo.findOne({
      where: { token: dto.token, used: false },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      throw invalidResetToken();
    }

    // Also revokes the tokens issued before: whoever had them may be the
    // reason for the reset.
    const tokenVersion = await this.usersService.updateUserPassword(
      resetToken.userId,
      dto.newPassword,
    );
    // The account was deleted since the link was sent.
    if (tokenVersion === null) throw invalidResetToken();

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

  /**
   * A new token for the device that made the change. A wrong current
   * password answers 400 WRONG_PASSWORD, and so does an account that only
   * signs in with Google or Apple, which has none.
   */
  async changePassword(
    user: User,
    payload: ChangePasswordInput,
  ): Promise<ChangePasswordResponseDto> {
    const userFound = await this.usersService.findById(user.id);
    // Deleted after JwtStrategy checked the token: the same answer it gives.
    if (!userFound) throw new UnauthorizedException();

    const valid =
      !!userFound.password &&
      (await bcrypt.compare(payload.currentPassword, userFound.password));
    if (!valid) {
      throw authError(
        AUTH_ERROR_CODES.wrongPassword,
        'The current password is wrong.',
      );
    }
    // Also revokes every token issued before, this device's included: it
    // gets a new one, signed with the new version.
    const tokenVersion = await this.usersService.updateUserPassword(
      user.id,
      payload.newPassword,
    );
    if (tokenVersion === null) throw new UnauthorizedException();

    return { accessToken: this.generateAccessToken(userFound, tokenVersion) };
  }

  /**
   * `tokenVersion` is the user's current `token_version`: the token stops
   * working once that is incremented (see JwtStrategy).
   */
  private generateAccessToken(
    user: Pick<UserDetail, 'id' | 'email'>,
    tokenVersion: number,
  ): string {
    return this.jwtService.sign(createJwtPayload(user, tokenVersion));
  }

  /** The account these credentials sign into. */
  private async validateUser(email: string, password: string): Promise<User> {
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

    return user;
  }
}
