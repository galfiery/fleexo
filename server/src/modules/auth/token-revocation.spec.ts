import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { createService } from '../../testing/create-service';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { AuthService } from './auth.service';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { JwtPayload } from './jwt-payload';
import { JwtStrategy } from './strategies/jwt.strategy';

/**
 * The whole revocation cycle with real tokens: signed by AuthService through
 * a real JwtService, verified with the same secret and checked by
 * JwtStrategy, as a request would be. Only the users table is faked, by an
 * in-memory account that follows the UsersService contract (see
 * users.service.spec.ts for the queries themselves).
 */
const SECRET = 'x'.repeat(32);

async function setup() {
  const account = {
    id: 'user-1',
    email: 'ada@example.com',
    firstName: 'Ada',
    password: await bcrypt.hash('first-password', 4),
    tokenVersion: 0,
    isActive: true,
  };

  const usersService = {
    findByUsername: async (email: string) =>
      email === account.email ? { ...account } : null,
    findById: async (id: string) => (id === account.id ? { ...account } : null),
    updateUserPassword: async (id: string, newPassword: string) => {
      if (id !== account.id) return null;
      account.password = await bcrypt.hash(newPassword, 4);
      account.tokenVersion++;
      return account.tokenVersion;
    },
    getActiveTokenVersion: async (id: string) =>
      id === account.id && account.isActive ? account.tokenVersion : null,
  };
  const resetTokenRepo = {
    findOne: async () => ({
      id: 'rt-1',
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 60_000),
    }),
    update: async () => undefined,
  };

  const jwtService = new JwtService({
    secret: SECRET,
    signOptions: { expiresIn: '60d' },
  });
  const auth = createService(AuthService, [
    [UsersService, usersService],
    [JwtService, jwtService],
    [PasswordResetToken, resetTokenRepo],
    [MailService, { sendPasswordChangedNotification: async () => true }],
    [SubscriptionsService, { getCurrentPlan: async () => 'STANDARD' }],
  ]);
  const strategy = new JwtStrategy(
    { get: () => SECRET } as any,
    usersService as any,
  );

  /** What a request with this token gets: the user, or a 401. */
  const authenticate = (token: string) =>
    strategy.validate(jwtService.verify<JwtPayload>(token));

  const login = async (password: string) =>
    (await auth.login(account.email, password)).accessToken;

  const changePassword = async (currentPassword: string, newPassword: string) =>
    auth.changePassword({ id: account.id } as any, {
      currentPassword,
      newPassword,
    });

  return { account, auth, jwtService, authenticate, login, changePassword };
}

const signedIn = { id: 'user-1', email: 'ada@example.com' };

describe('access token revocation', () => {
  it('accepts the token login signs', async () => {
    const { login, authenticate } = await setup();

    await expect(authenticate(await login('first-password'))).resolves.toEqual(
      signedIn,
    );
  });

  it('a password change revokes every token, and returns one that works', async () => {
    const { login, authenticate, changePassword } = await setup();
    const phone = await login('first-password');
    const stolen = await login('first-password');

    const result = await changePassword('first-password', 'second-password');

    if (!result) throw new Error('the password change failed');
    await expect(authenticate(phone)).rejects.toThrow(UnauthorizedException);
    await expect(authenticate(stolen)).rejects.toThrow(UnauthorizedException);
    await expect(authenticate(result.accessToken)).resolves.toEqual(signedIn);
  });

  it('a later change revokes the token the previous one returned', async () => {
    const { authenticate, changePassword } = await setup();

    const first = await changePassword('first-password', 'second-password');
    const second = await changePassword('second-password', 'third-password');

    if (!first || !second) throw new Error('a password change failed');
    await expect(authenticate(first.accessToken)).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(authenticate(second.accessToken)).resolves.toEqual(signedIn);
  });

  it('a wrong current password revokes nothing', async () => {
    const { login, authenticate, changePassword } = await setup();
    const phone = await login('first-password');

    await expect(
      changePassword('wrong-password', 'second-password'),
    ).resolves.toBe(false);

    await expect(authenticate(phone)).resolves.toEqual(signedIn);
  });

  it('a password reset revokes every token, and the new password signs in', async () => {
    const { auth, login, authenticate } = await setup();
    const stolen = await login('first-password');

    await expect(
      auth.resetPassword({ token: 'reset-token', newPassword: 'new-password' }),
    ).resolves.toBe(true);

    await expect(authenticate(stolen)).rejects.toThrow(UnauthorizedException);
    await expect(authenticate(await login('new-password'))).resolves.toEqual(
      signedIn,
    );
  });

  it('accepts a token issued before versions existed, until the first change', async () => {
    const { jwtService, authenticate, changePassword } = await setup();
    // As signed before this change: no `tv` claim.
    const legacy = jwtService.sign({ sub: 'user-1', email: 'ada@example.com' });

    await expect(authenticate(legacy)).resolves.toEqual(signedIn);

    await changePassword('first-password', 'second-password');

    await expect(authenticate(legacy)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects every token once the account is deactivated', async () => {
    const { account, login, authenticate } = await setup();
    const token = await login('first-password');

    account.isActive = false;

    await expect(authenticate(token)).rejects.toThrow(UnauthorizedException);
  });
});
