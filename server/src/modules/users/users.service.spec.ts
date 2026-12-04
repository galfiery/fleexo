import { UsersService } from './users.service';

function buildService() {
  const manager: any = {
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((_entity: any, data: any) => data),
    save: jest.fn(async (_entity: any, data: any) => data),
  };
  const currenciesService: any = {
    getByCode: jest.fn().mockResolvedValue({ id: 'eur' }),
  };
  const service = new UsersService({} as any, currenciesService);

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
    const service = new UsersService(usersRepository, {} as any);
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
