import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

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
    updateUserPassword: jest.fn().mockResolvedValue(true),
    findById: jest
      .fn()
      .mockResolvedValue({ id: 'user-1', email: 'a@b.c', firstName: 'A' }),
  };
  const mailService: any = {
    sendPasswordChangedNotification: jest.fn().mockResolvedValue(undefined),
  };
  const unused: any = {};

  const service = new AuthService(
    resetTokenRepo,
    unused,
    usersService,
    unused,
    unused,
    unused,
    mailService,
    unused,
  );

  return { service, resetTokenRepo, usersService };
}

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
      ).resolves.toBe(false);
      expect(resetTokenRepo.findOne).not.toHaveBeenCalled();
      expect(usersService.updateUserPassword).not.toHaveBeenCalled();
    },
  );

  it('rejects a missing body', async () => {
    const { service, resetTokenRepo } = buildService();

    await expect(service.resetPassword(undefined as any)).resolves.toBe(false);
    expect(resetTokenRepo.findOne).not.toHaveBeenCalled();
  });

  it('still resets the password with a valid token, and marks it used', async () => {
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

  it('rejects an expired token', async () => {
    const { service, resetTokenRepo, usersService } = buildService();
    resetTokenRepo.findOne.mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      expiresAt: new Date(Date.now() - 1000),
    });

    await expect(
      service.resetPassword({ token: 'valid-token', newPassword: 'x' }),
    ).resolves.toBe(false);
    expect(usersService.updateUserPassword).not.toHaveBeenCalled();
  });
});

describe('AuthService registration', () => {
  const body: any = {
    firstName: 'ada',
    lastName: 'lovelace',
    email: ' Ada@Example.com ',
    password: 'secret-password',
    id: 'victim-id',
    googleId: 'forged-google',
    appleId: 'forged-apple',
    isActive: false,
  };

  function setup() {
    const manager = {};
    const usersService: any = {
      createUser: jest
        .fn()
        .mockResolvedValue({ id: 'new-user', email: 'ada@example.com' }),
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
    const service = new AuthService(
      {} as any,
      emailVerificationRepo,
      usersService,
      jwtService,
      walletsService,
      dataSource,
      {} as any,
      {} as any,
    );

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
    });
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
