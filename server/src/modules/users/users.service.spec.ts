import bcrypt from 'bcrypt';
import { IsNull } from 'typeorm';
import { CurrenciesService } from '../currencies/currencies.service';
import { createService } from '../../testing/create-service';
import { UsersService } from './users.service';
import { User } from './entities/users.entity';

function buildService() {
  const manager: any = {
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((_entity: any, data: any) => data),
    save: jest.fn(async (_entity: any, data: any) => data),
  };
  const currenciesService: any = {
    getByCode: jest.fn().mockResolvedValue({ id: 'eur' }),
  };
  const service = createService(UsersService, [
    [CurrenciesService, currenciesService],
  ]);

  return { service, manager };
}

describe('UsersService.createUser', () => {
  const base: any = {
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'Ada@Example.com',
    password: 'secret-password',
  };

  it('never lets the payload set the id or any other non-registration column', async () => {
    const { service, manager } = buildService();

    await service.createUser(
      {
        ...base,
        id: 'victim-id',
        isActive: false,
        currencyId: 'other',
        appVersion: '9.9.9',
        createdAt: new Date(0),
      },
      manager,
    );

    const saved = manager.save.mock.calls[0][1];
    expect(saved).not.toHaveProperty('id');
    expect(saved).not.toHaveProperty('appVersion');
    expect(saved.isActive).toBe(true);
    expect(saved.currencyId).toBe('eur');
    expect(saved.createdAt).not.toEqual(new Date(0));
  });

  it('still saves the registration fields, with the password hashed', async () => {
    const { service, manager } = buildService();

    await service.createUser(base, manager);

    const saved = manager.save.mock.calls[0][1];
    expect(saved).toMatchObject({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      googleId: null,
      appleId: null,
    });
    expect(saved.password).toMatch(/^\$2/);
  });

  it('returns the token_version of the saved row, read back by save()', async () => {
    const { service, manager } = buildService();
    manager.save.mockImplementation(async (_entity: any, data: any) => ({
      ...data,
      id: 'new-user',
      tokenVersion: 3,
    }));

    const created = await service.createUser(base, manager);

    expect(created.tokenVersion).toBe(3);
    expect(created.user).toMatchObject({
      id: 'new-user',
      email: 'ada@example.com',
    });
  });

  it.each([
    ['googleId', 'google-1'],
    ['appleId', 'apple-1'],
  ])('keeps the %s of a social sign-up', async (key, value) => {
    const { service, manager } = buildService();

    await service.createUser(
      { ...base, password: null, [key]: value },
      manager,
    );

    expect(manager.save.mock.calls[0][1]).toMatchObject({
      [key]: value,
      password: undefined,
    });
  });
});

describe('UsersService.findBySocialId', () => {
  function withRow(row: Record<string, unknown> | null) {
    const usersRepository: any = { findOne: jest.fn().mockResolvedValue(row) };
    const service = createService(UsersService, [[User, usersRepository]]);
    return { service, usersRepository };
  }

  it.each([
    ['googleId', { googleId: 'Id-1' }],
    ['appleId', { appleId: 'Id-1' }],
  ] as const)('looks up the %s column', async (provider, where) => {
    const { service, usersRepository } = withRow({ id: 'u1', ...where });

    await expect(service.findBySocialId(provider, 'Id-1')).resolves.toEqual({
      id: 'u1',
      ...where,
    });
    expect(usersRepository.findOne).toHaveBeenCalledWith({
      where,
      relations: ['currency'],
    });
  });

  it('ignores a row the database only matched ignoring case', async () => {
    const { service } = withRow({ id: 'u1', googleId: 'id-1' });

    await expect(service.findBySocialId('googleId', 'Id-1')).resolves.toBe(
      null,
    );
  });

  it('never queries for an empty id', async () => {
    const { service, usersRepository } = withRow({ id: 'u1', googleId: null });

    await expect(service.findBySocialId('googleId', '')).resolves.toBe(null);
    expect(usersRepository.findOne).not.toHaveBeenCalled();
  });
});

describe('UsersService.updateUserPassword', () => {
  /** `row`: what the transaction reads back after the update. */
  function setup(affected: number, row: Record<string, unknown> | null) {
    const manager: any = {
      update: jest.fn().mockResolvedValue({ affected }),
      findOne: jest.fn().mockResolvedValue(row),
    };
    const usersRepository: any = {
      manager: { transaction: jest.fn(async (work: any) => work(manager)) },
    };
    const service = createService(UsersService, [[User, usersRepository]]);
    return { service, manager, usersRepository };
  }

  it('stores the hash and increments the token version in one update', async () => {
    const { service, manager } = setup(1, { id: 'u1', tokenVersion: 3 });

    await service.updateUserPassword('u1', 'new-password');

    expect(manager.update).toHaveBeenCalledTimes(1);
    const [entity, where, values] = manager.update.mock.calls[0];
    expect(entity).toBe(User);
    expect(where).toEqual({ id: 'u1' });
    await expect(bcrypt.compare('new-password', values.password)).resolves.toBe(
      true,
    );
    expect(values.tokenVersion()).toBe('token_version + 1');
  });

  it('returns the new version, read back in the same transaction', async () => {
    const { service, manager, usersRepository } = setup(1, {
      id: 'u1',
      tokenVersion: 3,
    });

    await expect(service.updateUserPassword('u1', 'x')).resolves.toBe(3);
    expect(usersRepository.manager.transaction).toHaveBeenCalledTimes(1);
    expect(manager.findOne).toHaveBeenCalledWith(User, {
      select: { id: true, tokenVersion: true },
      where: { id: 'u1' },
    });
  });

  it('returns null for a missing user, without reading anything back', async () => {
    const { service, manager } = setup(0, null);

    await expect(service.updateUserPassword('u1', 'x')).resolves.toBe(null);
    expect(manager.findOne).not.toHaveBeenCalled();
  });
});

describe('UsersService.getActiveTokenVersion', () => {
  function withRow(row: Record<string, unknown> | null) {
    const usersRepository: any = { findOne: jest.fn().mockResolvedValue(row) };
    const service = createService(UsersService, [[User, usersRepository]]);
    return { service, usersRepository };
  }

  it('reads the version of an active user, in one query', async () => {
    const { service, usersRepository } = withRow({ id: 'u1', tokenVersion: 4 });

    await expect(service.getActiveTokenVersion('u1')).resolves.toBe(4);
    expect(usersRepository.findOne).toHaveBeenCalledTimes(1);
    expect(usersRepository.findOne).toHaveBeenCalledWith({
      select: { id: true, tokenVersion: true },
      where: { id: 'u1', isActive: true },
    });
  });

  it('returns 0 for a user still at the first version', async () => {
    const { service } = withRow({ id: 'u1', tokenVersion: 0 });

    await expect(service.getActiveTokenVersion('u1')).resolves.toBe(0);
  });

  it('returns null when no active user has that id', async () => {
    const { service } = withRow(null);

    await expect(service.getActiveTokenVersion('u1')).resolves.toBe(null);
  });

  it('never queries for an empty id', async () => {
    const { service, usersRepository } = withRow({ id: 'u1', tokenVersion: 0 });

    await expect(service.getActiveTokenVersion('')).resolves.toBe(null);
    expect(usersRepository.findOne).not.toHaveBeenCalled();
  });
});

describe('UsersService.linkSocialAccount', () => {
  function withUpdate(update: jest.Mock) {
    const usersRepository: any = { update };
    const service = createService(UsersService, [[User, usersRepository]]);
    return { service, usersRepository };
  }

  it.each(['googleId', 'appleId'] as const)(
    'sets %s only where it is still empty',
    async (provider) => {
      const update = jest.fn().mockResolvedValue({ affected: 1 });
      const { service } = withUpdate(update);

      await expect(
        service.linkSocialAccount('u1', provider, 'id-1'),
      ).resolves.toBe(true);
      expect(update).toHaveBeenCalledWith(
        { id: 'u1', [provider]: IsNull() },
        { [provider]: 'id-1' },
      );
    },
  );

  it('reports an account linked meanwhile', async () => {
    const { service } = withUpdate(
      jest.fn().mockResolvedValue({ affected: 0 }),
    );

    await expect(
      service.linkSocialAccount('u1', 'googleId', 'id-1'),
    ).resolves.toBe(false);
  });

  it('reports an identity already linked to another account', async () => {
    const { service } = withUpdate(
      jest.fn().mockRejectedValue({ driverError: { code: 'ER_DUP_ENTRY' } }),
    );

    await expect(
      service.linkSocialAccount('u1', 'googleId', 'id-1'),
    ).resolves.toBe(false);
  });

  it('lets any other database error through', async () => {
    const failure = new Error('connection lost');
    const { service } = withUpdate(jest.fn().mockRejectedValue(failure));

    await expect(
      service.linkSocialAccount('u1', 'googleId', 'id-1'),
    ).rejects.toBe(failure);
  });

  it('never links an empty id', async () => {
    const update = jest.fn();
    const { service } = withUpdate(update);

    await expect(service.linkSocialAccount('u1', 'appleId', '')).resolves.toBe(
      false,
    );
    expect(update).not.toHaveBeenCalled();
  });
});

describe('UsersService.updateProfile', () => {
  it('never sets a Google or Apple id', async () => {
    const usersRepository: any = {
      findOne: jest.fn().mockResolvedValue({ id: 'u1' }),
      update: jest.fn(),
      createQueryBuilder: () => ({
        leftJoinAndSelect() {
          return this;
        },
        where() {
          return this;
        },
        getOne: jest.fn().mockResolvedValue({ id: 'u1' }),
      }),
    };
    const service = createService(UsersService, [[User, usersRepository]]);

    await service.updateProfile('u1', {
      firstName: 'Ada',
      googleId: 'attacker',
      appleId: 'attacker',
    } as any);

    const data = usersRepository.update.mock.calls[0][1];
    expect(data.firstName).toBe('Ada');
    expect(data).not.toHaveProperty('googleId');
    expect(data).not.toHaveProperty('appleId');
  });
});
