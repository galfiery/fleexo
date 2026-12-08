import { UnauthorizedException } from '@nestjs/common';
import { AUTH_ERROR_CODES } from '@fleexo/shared';
import appleSignin from 'apple-signin-auth';
import bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { createService } from '../../testing/create-service';
import { UsersService } from '../users/users.service';
import { WalletsService } from '../wallets/wallets.service';
import { MailService } from '../mail/mail.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { AuthService } from './auth.service';
import { EmailVerificationToken } from './entities/email-verification-token.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';

const mockGoogleVerify = jest.fn();
jest.mock('google-auth-library', () => ({
  // Lazy: the client is built when auth.service is imported, before this
  // file's own constants exist.
  OAuth2Client: jest.fn(() => ({
    verifyIdToken: (...args: unknown[]) => mockGoogleVerify(...args),
  })),
}));
jest.mock('apple-signin-auth', () => ({
  __esModule: true,
  default: { verifyIdToken: jest.fn() },
}));
const mockAppleVerify = appleSignin.verifyIdToken as jest.Mock;

function buildService() {
  const resetTokenRepo: any = {
    findOne: jest.fn().mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      token: 'valid-token',
      used: false,
      expiresAt: new Date(Date.now() + 60_000),
    }),
    update: jest.fn().mockResolvedValue(undefined),
  };
  const usersService: any = {
    // The new token version.
    updateUserPassword: jest.fn().mockResolvedValue(1),
    findById: jest
      .fn()
      .mockResolvedValue({ id: 'user-1', email: 'a@b.c', firstName: 'A' }),
  };
  const mailService: any = {
    sendPasswordChangedNotification: jest.fn().mockResolvedValue(undefined),
  };
  const service = createService(AuthService, [
    [PasswordResetToken, resetTokenRepo],
    [UsersService, usersService],
    [MailService, mailService],
  ]);

  return { service, resetTokenRepo, usersService };
}

/** The 400 a password endpoint answers for a case the app shows itself. */
const authError = (code: string) => ({ status: 400, response: { code } });
const invalidLink = authError(AUTH_ERROR_CODES.invalidResetToken);
const wrongPassword = authError(AUTH_ERROR_CODES.wrongPassword);

describe('AuthService.resetPassword', () => {
  it.each([
    ['missing', {}],
    ['undefined', { token: undefined }],
    ['null', { token: null }],
    ['empty', { token: '' }],
    ['blank', { token: '   ' }],
    ['an object', { token: { any: 'thing' } }],
    ['an array', { token: ['valid-token'] }],
    ['a number', { token: 1 }],
    ['a boolean', { token: true }],
  ])(
    'rejects a token that is %s, without querying or changing anything',
    async (_label, body) => {
      const { service, resetTokenRepo, usersService } = buildService();

      await expect(
        service.resetPassword({ ...body, newPassword: 'new-password' } as any),
      ).rejects.toMatchObject(invalidLink);
      expect(resetTokenRepo.findOne).not.toHaveBeenCalled();
      expect(usersService.updateUserPassword).not.toHaveBeenCalled();
    },
  );

  it('rejects a missing body', async () => {
    const { service, resetTokenRepo } = buildService();

    await expect(service.resetPassword(undefined as any)).rejects.toMatchObject(
      invalidLink,
    );
    expect(resetTokenRepo.findOne).not.toHaveBeenCalled();
  });

  it('resets the password with a valid token (revoking the tokens), and marks it used', async () => {
    const { service, resetTokenRepo, usersService } = buildService();

    await expect(
      service.resetPassword({
        token: 'valid-token',
        newPassword: 'new-password',
      }),
    ).resolves.toBe(true);
    expect(resetTokenRepo.findOne).toHaveBeenCalledWith({
      where: { token: 'valid-token', used: false },
    });
    expect(usersService.updateUserPassword).toHaveBeenCalledWith(
      'user-1',
      'new-password',
    );
    expect(resetTokenRepo.update).toHaveBeenCalledWith(
      { id: 'rt-1' },
      { used: true },
    );
  });

  it('rejects the link when the user is gone, leaving it unused', async () => {
    const { service, resetTokenRepo, usersService } = buildService();
    usersService.updateUserPassword.mockResolvedValue(null);

    await expect(
      service.resetPassword({ token: 'valid-token', newPassword: 'x' }),
    ).rejects.toMatchObject(invalidLink);
    expect(resetTokenRepo.update).not.toHaveBeenCalled();
  });

  it('rejects an expired token', async () => {
    const { service, resetTokenRepo, usersService } = buildService();
    resetTokenRepo.findOne.mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      expiresAt: new Date(Date.now() - 1000),
    });

    await expect(
      service.resetPassword({ token: 'valid-token', newPassword: 'x' }),
    ).rejects.toMatchObject(invalidLink);
    expect(usersService.updateUserPassword).not.toHaveBeenCalled();
  });
});

describe('AuthService.changePassword', () => {
  async function setup() {
    const usersService: any = {
      findById: jest.fn().mockResolvedValue({
        id: 'user-1',
        email: 'ada@example.com',
        password: await bcrypt.hash('current-password', 4),
      }),
      // The version the update has just set.
      updateUserPassword: jest.fn().mockResolvedValue(5),
    };
    const jwtService: any = { sign: jest.fn().mockReturnValue('new-jwt') };
    const service = createService(AuthService, [
      [UsersService, usersService],
      [JwtService, jwtService],
    ]);
    return { service, usersService, jwtService };
  }

  const change = (service: AuthService, currentPassword: string) =>
    service.changePassword({ id: 'user-1' } as any, {
      currentPassword,
      newPassword: 'new-password',
    });

  it('sets the new password through updateUserPassword, which revokes the tokens', async () => {
    const { service, usersService } = await setup();

    await change(service, 'current-password');

    expect(usersService.updateUserPassword).toHaveBeenCalledWith(
      'user-1',
      'new-password',
    );
  });

  it('answers with a token signed with the new version', async () => {
    const { service, jwtService } = await setup();

    await expect(change(service, 'current-password')).resolves.toEqual({
      accessToken: 'new-jwt',
    });
    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'ada@example.com',
      tv: 5,
    });
  });

  it('answers 400 WRONG_PASSWORD, changing nothing and signing nothing, with a wrong current password', async () => {
    const { service, usersService, jwtService } = await setup();

    await expect(change(service, 'wrong-password')).rejects.toMatchObject(
      wrongPassword,
    );
    expect(usersService.updateUserPassword).not.toHaveBeenCalled();
    expect(jwtService.sign).not.toHaveBeenCalled();
  });

  it('answers 400 WRONG_PASSWORD for an account without a password (Google/Apple only)', async () => {
    const { service, usersService } = await setup();
    usersService.findById.mockResolvedValue({
      id: 'user-1',
      email: 'ada@example.com',
      password: null,
    });

    await expect(change(service, 'anything')).rejects.toMatchObject(
      wrongPassword,
    );
    expect(usersService.updateUserPassword).not.toHaveBeenCalled();
  });

  it('answers 401 when the user is gone', async () => {
    const { service, usersService } = await setup();
    usersService.findById.mockResolvedValue(null);

    await expect(change(service, 'current-password')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(usersService.updateUserPassword).not.toHaveBeenCalled();
  });

  it('answers 401 when the user is gone by the time of the update', async () => {
    const { service, usersService, jwtService } = await setup();
    usersService.updateUserPassword.mockResolvedValue(null);

    await expect(change(service, 'current-password')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(jwtService.sign).not.toHaveBeenCalled();
  });
});

describe('AuthService registration', () => {
  // As verifyRegistrationSchema hands it over: the email already normalized.
  const body: any = {
    firstName: 'ada',
    lastName: 'lovelace',
    email: 'ada@example.com',
    password: 'secret-password',
    id: 'victim-id',
    googleId: 'forged-google',
    appleId: 'forged-apple',
    isActive: false,
  };

  function setup() {
    const manager = {};
    const usersService: any = {
      createUser: jest.fn().mockResolvedValue({
        // Not 0: the token must carry the version the row was created with.
        user: { id: 'new-user', email: 'ada@example.com' },
        tokenVersion: 7,
      }),
    };
    const plain = (value: any) =>
      String(value).normalize('NFD').replace(/\p{M}/gu, '');
    const pending: any = {
      attempts: 0,
      id: 'verification-1',
      token: '123456',
      email: 'ada@example.com',
      expiresAt: new Date(Date.now() + 60_000),
    };
    const emailVerificationRepo: any = {
      // Like TypeORM, ignores undefined/null conditions; like the database, accents.
      find: jest.fn(async ({ where }: any) =>
        Object.entries(where).every(
          ([key, value]) =>
            value === undefined ||
            value === null ||
            plain(pending[key]) === plain(value),
        )
          ? [pending]
          : [],
      ),
      createQueryBuilder: jest.fn(() => {
        const qb: any = {};
        for (const m of ['update', 'set']) qb[m] = () => qb;
        qb.where = (_sql: string, { max }: any) => ((qb.max = max), qb);
        qb.execute = async () => {
          if (pending.attempts >= qb.max) return { affected: 0 };
          pending.attempts++;
          return { affected: 1 };
        };
        return qb;
      }),
      delete: jest.fn(),
    };
    const jwtService: any = { sign: jest.fn().mockReturnValue('jwt') };
    const walletsService: any = { createWallet: jest.fn() };
    const dataSource: any = {
      createQueryRunner: () => ({
        connect: jest.fn(),
        startTransaction: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
        manager,
      }),
    };
    const service = createService(AuthService, [
      [EmailVerificationToken, emailVerificationRepo],
      [UsersService, usersService],
      [JwtService, jwtService],
      [WalletsService, walletsService],
      [DataSource, dataSource],
    ]);

    return {
      service,
      usersService,
      jwtService,
      manager,
      emailVerificationRepo,
      pending,
    };
  }

  it('only forwards the registration fields', async () => {
    const { service, usersService, jwtService, manager } = setup();

    await service.verifyEmailAndRegister('123456', { ...body });

    expect(usersService.createUser).toHaveBeenCalledWith(
      {
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        password: 'secret-password',
        googleId: null,
        appleId: null,
      },
      manager,
    );
    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: 'new-user',
      email: 'ada@example.com',
      tv: 7,
    });
  });

  it('leaves the body it is given as it is', async () => {
    const { service } = setup();
    const given = { ...body };

    await service.verifyEmailAndRegister('123456', given);

    expect(given).toEqual(body);
  });

  it.each([
    [undefined],
    [null],
    [''],
    ['   '],
    [123456],
    [{}],
    [['123456']],
    ['000000'],
  ])('rejects the code %j without creating an account', async (token: any) => {
    const { service, usersService } = setup();

    await expect(
      service.verifyEmailAndRegister(token, { ...body }),
    ).rejects.toThrow(UnauthorizedException);
    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it.each([[undefined], [null], [''], [{}], ['someone@example.com']])(
    'rejects a valid code for the email %j',
    async (email: any) => {
      const { service, usersService } = setup();

      await expect(
        service.verifyEmailAndRegister('123456', { ...body, email }),
      ).rejects.toThrow(UnauthorizedException);
      expect(usersService.createUser).not.toHaveBeenCalled();
    },
  );

  it('rejects an expired code', async () => {
    const { service, usersService, pending } = setup();
    pending.expiresAt = new Date(Date.now() - 1);

    await expect(
      service.verifyEmailAndRegister('123456', { ...body }),
    ).rejects.toThrow(UnauthorizedException);
    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it('rejects a code sent to a look-alike address', async () => {
    const { service, usersService, pending } = setup();
    pending.email = 'ada@exämple.com';

    await expect(
      service.verifyEmailAndRegister('123456', { ...body }),
    ).rejects.toThrow(UnauthorizedException);
    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it('accepts the right code after a few wrong ones', async () => {
    const { service, usersService } = setup();
    for (let i = 0; i < 4; i++) {
      await expect(
        service.verifyEmailAndRegister('000000', { ...body }),
      ).rejects.toThrow();
    }

    await service.verifyEmailAndRegister('123456', { ...body });
    expect(usersService.createUser).toHaveBeenCalledTimes(1);
  });

  it('refuses even the right code after five wrong ones', async () => {
    const { service, usersService } = setup();
    for (let i = 0; i < 5; i++) {
      await expect(
        service.verifyEmailAndRegister('000000', { ...body }),
      ).rejects.toThrow();
    }

    await expect(
      service.verifyEmailAndRegister('123456', { ...body }),
    ).rejects.toThrow(UnauthorizedException);
    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it('deletes the codes of that email once used', async () => {
    const { service, emailVerificationRepo } = setup();

    await service.verifyEmailAndRegister('123456', { ...body });

    expect(emailVerificationRepo.delete).toHaveBeenCalledWith({
      email: 'ada@example.com',
    });
  });
});

describe('AuthService.login', () => {
  function setup(account: Record<string, unknown> | null) {
    const usersService: any = {
      findByUsername: jest.fn().mockResolvedValue(account),
    };
    const jwtService: any = { sign: jest.fn().mockReturnValue('jwt') };
    const subscriptionsService: any = {
      getCurrentPlan: jest.fn().mockResolvedValue('PREMIUM'),
    };
    const service = createService(AuthService, [
      [UsersService, usersService],
      [JwtService, jwtService],
      [SubscriptionsService, subscriptionsService],
    ]);
    return { service, jwtService };
  }

  const account = async () => ({
    id: 'user-1',
    email: 'ada@example.com',
    firstName: 'Ada',
    password: await bcrypt.hash('right-password', 4),
    tokenVersion: 2,
  });

  it("signs the account's token version into the token", async () => {
    const { service, jwtService } = setup(await account());

    await expect(
      service.login('ada@example.com', 'right-password'),
    ).resolves.toMatchObject({
      accessToken: 'jwt',
      user: { id: 'user-1', plan: 'PREMIUM' },
    });
    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'ada@example.com',
      tv: 2,
    });
  });

  it('does not expose the token version in the user it returns', async () => {
    const { service } = setup(await account());

    const { user } = await service.login('ada@example.com', 'right-password');

    expect(user).not.toHaveProperty('tokenVersion');
  });

  it('rejects a wrong password without signing a token', async () => {
    const { service, jwtService } = setup(await account());

    await expect(
      service.login('ada@example.com', 'wrong-password'),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials.'));
    expect(jwtService.sign).not.toHaveBeenCalled();
  });
});

describe('AuthService social login', () => {
  const existing = {
    id: 'victim',
    email: 'ada@example.com',
    googleId: null as string | null,
    appleId: null as string | null,
    // Not the default: the token must carry the account's own version.
    tokenVersion: 3,
  };

  /**
   * `account` is what the email lookup returns, whatever the address asked
   * for (as the database may, ignoring case and accents); `linked` is the
   * account already linked to the token's identity.
   */
  function setup(
    account: typeof existing | null = { ...existing },
    linked: typeof existing | null = null,
  ) {
    const usersService: any = {
      findBySocialId: jest.fn().mockResolvedValue(linked),
      findByUsername: jest.fn().mockResolvedValue(account),
      linkSocialAccount: jest.fn().mockResolvedValue(true),
      createUser: jest.fn().mockResolvedValue({
        // Not 0: the token must carry the version the row was created with.
        user: { id: 'new-user', email: 'new@example.com' },
        tokenVersion: 7,
      }),
    };
    const jwtService: any = { sign: jest.fn().mockReturnValue('jwt') };
    const dataSource: any = {
      createQueryRunner: () => queryRunner,
    };
    const queryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {},
    };
    const subscriptionsService: any = {
      getCurrentPlan: jest.fn().mockResolvedValue('STANDARD'),
    };
    const service = createService(AuthService, [
      [UsersService, usersService],
      [JwtService, jwtService],
      [WalletsService, { createWallet: jest.fn() }],
      [DataSource, dataSource],
      [SubscriptionsService, subscriptionsService],
    ]);

    return { service, usersService, jwtService, queryRunner };
  }

  const google = (payload: Record<string, unknown> | undefined) =>
    mockGoogleVerify.mockResolvedValue({ getPayload: () => payload });

  beforeEach(() => {
    mockGoogleVerify.mockReset();
    mockAppleVerify.mockReset();
  });

  describe('Google', () => {
    const verified = {
      email: 'ada@example.com',
      email_verified: true,
      sub: 'google-ada',
    };

    it.each([
      ['unverified', { ...verified, email_verified: false }],
      ['missing email_verified', { ...verified, email_verified: undefined }],
      ['email_verified as a string', { ...verified, email_verified: 'true' }],
      ['missing email', { ...verified, email: undefined }],
      ['missing sub', { ...verified, sub: undefined }],
      ['no payload', undefined],
    ])('rejects a token that is %s', async (_label, payload) => {
      const { service, usersService, jwtService } = setup();
      google(payload);

      await expect(service.googleLogin('token')).rejects.toThrow(
        new UnauthorizedException('Invalid Google token.'),
      );
      expect(usersService.linkSocialAccount).not.toHaveBeenCalled();
      expect(usersService.createUser).not.toHaveBeenCalled();
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it('signs into the account with that verified address, and links it', async () => {
      const { service, usersService, jwtService } = setup();
      google({ ...verified, email: ' Ada@Example.com ' });

      await expect(service.googleLogin('token')).resolves.toMatchObject({
        accessToken: 'jwt',
        user: { id: 'victim', googleId: 'google-ada' },
      });
      expect(usersService.findByUsername).toHaveBeenCalledWith(
        'ada@example.com',
      );
      expect(usersService.linkSocialAccount).toHaveBeenCalledWith(
        'victim',
        'googleId',
        'google-ada',
      );
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'victim',
        email: 'ada@example.com',
        tv: 3,
      });
    });

    it('signs into the account linked to that Google identity, even after an address change', async () => {
      const { service, usersService, jwtService } = setup(null, {
        ...existing,
        email: 'ada@old-domain.com',
        googleId: 'google-ada',
      });
      google({ ...verified, email: 'ada@new-domain.com' });

      await service.googleLogin('token');

      expect(usersService.findBySocialId).toHaveBeenCalledWith(
        'googleId',
        'google-ada',
      );
      expect(usersService.findByUsername).not.toHaveBeenCalled();
      expect(usersService.linkSocialAccount).not.toHaveBeenCalled();
      expect(usersService.createUser).not.toHaveBeenCalled();
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'victim',
        email: 'ada@old-domain.com',
        tv: 3,
      });
    });

    it('rejects an account linked to another Google identity', async () => {
      const { service, jwtService } = setup({
        ...existing,
        googleId: 'google-someone-else',
      });
      google(verified);

      await expect(service.googleLogin('token')).rejects.toThrow(
        /linked to a different Google account/,
      );
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it('signs in when a concurrent sign-in linked the same identity first', async () => {
      const { service, usersService, jwtService } = setup();
      usersService.linkSocialAccount.mockResolvedValue(false);
      usersService.findBySocialId
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ ...existing, googleId: 'google-ada' });
      google(verified);

      await expect(service.googleLogin('token')).resolves.toMatchObject({
        accessToken: 'jwt',
      });
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'victim',
        email: 'ada@example.com',
        tv: 3,
      });
    });

    it.each([
      ['to another identity', null],
      ['this identity to another account', { ...existing, id: 'other-user' }],
    ])(
      'rejects when a concurrent request linked %s first',
      async (_label, linkedNow) => {
        const { service, usersService, jwtService } = setup();
        usersService.linkSocialAccount.mockResolvedValue(false);
        usersService.findBySocialId
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(linkedNow);
        google(verified);

        await expect(service.googleLogin('token')).rejects.toThrow(
          /linked to a different Google account/,
        );
        expect(jwtService.sign).not.toHaveBeenCalled();
      },
    );

    it('rejects an account the database only matched as a look-alike', async () => {
      const { service, jwtService } = setup({
        ...existing,
        email: 'ada@exämple.com',
      });
      google(verified);

      await expect(service.googleLogin('token')).rejects.toThrow(
        /similar email address already exists: this Google account/,
      );
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it('creates an account for a new verified address', async () => {
      const { service, usersService, jwtService } = setup(null);
      google({ ...verified, email: 'New@Example.com' });

      await service.googleLogin('token');

      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'new-user',
        email: 'new@example.com',
        tv: 7,
      });
      expect(usersService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'new@example.com',
          googleId: 'google-ada',
        }),
        {},
      );
    });

    it('answers 401, not 500, when a concurrent sign-in created the account first', async () => {
      const { service, usersService, jwtService, queryRunner } = setup(null);
      usersService.createUser.mockRejectedValue({
        driverError: { code: 'ER_DUP_ENTRY' },
      });
      google(verified);

      await expect(service.googleLogin('token')).rejects.toThrow(
        new UnauthorizedException('Sign-in failed, please try again.'),
      );
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it('still lets any other creation error through', async () => {
      const { service, usersService } = setup(null);
      const failure = new Error('connection lost');
      usersService.createUser.mockRejectedValue(failure);
      google(verified);

      await expect(service.googleLogin('token')).rejects.toBe(failure);
    });
  });

  describe('Apple', () => {
    const verified = {
      email: 'ada@example.com',
      email_verified: 'true',
      sub: 'apple-ada',
    };

    it.each([
      ['unverified', { ...verified, email_verified: 'false' }],
      ['unverified (boolean)', { ...verified, email_verified: false }],
      ['missing email_verified', { ...verified, email_verified: undefined }],
      ['missing email', { ...verified, email: undefined }],
      ['missing sub', { ...verified, sub: undefined }],
    ])('rejects a token that is %s', async (_label, claims) => {
      const { service, usersService, jwtService } = setup();
      mockAppleVerify.mockResolvedValue(claims);

      await expect(service.appleLogin('token')).rejects.toThrow(
        new UnauthorizedException('Invalid Apple token.'),
      );
      expect(usersService.linkSocialAccount).not.toHaveBeenCalled();
      expect(usersService.createUser).not.toHaveBeenCalled();
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it.each([['true'], [true]])(
      'accepts email_verified %j and links the account',
      async (emailVerified) => {
        const { service, usersService } = setup();
        mockAppleVerify.mockResolvedValue({
          ...verified,
          email_verified: emailVerified,
        });

        await expect(service.appleLogin('token')).resolves.toMatchObject({
          accessToken: 'jwt',
        });
        expect(usersService.linkSocialAccount).toHaveBeenCalledWith(
          'victim',
          'appleId',
          'apple-ada',
        );
      },
    );

    it('signs into the account linked to that Apple identity, even after an address change', async () => {
      const { service, usersService, jwtService } = setup(null, {
        ...existing,
        email: 'ada@old-domain.com',
        appleId: 'apple-ada',
      });
      mockAppleVerify.mockResolvedValue({
        ...verified,
        email: 'ada@new-domain.com',
      });

      await service.appleLogin('token');

      expect(usersService.findBySocialId).toHaveBeenCalledWith(
        'appleId',
        'apple-ada',
      );
      expect(usersService.findByUsername).not.toHaveBeenCalled();
      expect(usersService.linkSocialAccount).not.toHaveBeenCalled();
      expect(usersService.createUser).not.toHaveBeenCalled();
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'victim',
        email: 'ada@old-domain.com',
        tv: 3,
      });
    });

    it('rejects an account linked to another Apple identity', async () => {
      const { service, jwtService } = setup({
        ...existing,
        appleId: 'apple-someone-else',
      });
      mockAppleVerify.mockResolvedValue(verified);

      await expect(service.appleLogin('token')).rejects.toThrow(
        /linked to a different Apple account/,
      );
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it('rejects an account the database only matched as a look-alike', async () => {
      const { service, usersService, jwtService } = setup({
        ...existing,
        email: 'ada@exämple.com',
      });
      mockAppleVerify.mockResolvedValue(verified);

      await expect(service.appleLogin('token')).rejects.toThrow(
        /similar email address already exists: this Apple account/,
      );
      expect(usersService.linkSocialAccount).not.toHaveBeenCalled();
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it('creates an account for a new verified address, with the names the app sent', async () => {
      const { service, usersService } = setup(null);
      mockAppleVerify.mockResolvedValue({
        ...verified,
        email: ' New@Example.com ',
      });

      await expect(
        service.appleLogin('token', 'Ada', 'Lovelace'),
      ).resolves.toMatchObject({ accessToken: 'jwt' });

      expect(usersService.createUser).toHaveBeenCalledWith(
        {
          email: 'new@example.com',
          firstName: 'Ada',
          lastName: 'Lovelace',
          appleId: 'apple-ada',
          password: null,
        },
        {},
      );
    });

    it('creates the account with empty names when the app sent none', async () => {
      // Apple gives the app the user's name only on the first authorization.
      const { service, usersService } = setup(null);
      mockAppleVerify.mockResolvedValue(verified);

      await service.appleLogin('token');

      expect(usersService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ firstName: '', lastName: '' }),
        {},
      );
    });

    it('ignores names that are not strings', async () => {
      // They come straight from the request body: nothing validates them.
      const { service, usersService } = setup(null);
      mockAppleVerify.mockResolvedValue(verified);

      await service.appleLogin('token', { a: 1 } as any, ['x'] as any);

      expect(usersService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ firstName: '', lastName: '' }),
        {},
      );
    });

    it('answers 401, not 500, when a concurrent sign-in created the account first', async () => {
      const { service, usersService, jwtService, queryRunner } = setup(null);
      usersService.createUser.mockRejectedValue({ code: 'ER_DUP_ENTRY' });
      mockAppleVerify.mockResolvedValue(verified);

      await expect(service.appleLogin('token')).rejects.toThrow(
        new UnauthorizedException('Sign-in failed, please try again.'),
      );
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(jwtService.sign).not.toHaveBeenCalled();
    });
  });
});
