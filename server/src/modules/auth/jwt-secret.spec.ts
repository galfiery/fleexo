import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { UsersService } from '../users/users.service';
import { AuthModule } from './auth.module';
import { getJwtSecret } from './jwt-secret';
import { JwtStrategy } from './strategies/jwt.strategy';

describe('JWT secret', () => {
  const original = process.env.JWT_SECRET;
  const strong = 'x'.repeat(32);

  afterEach(() => {
    if (original === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = original;
  });

  const config = (value?: string) =>
    ({ get: () => value }) as unknown as ConfigService;

  it.each([
    undefined,
    '',
    '   ',
    'supersecretkey',
    'x'.repeat(31),
    ` ${'x'.repeat(31)} `,
  ])('rejects %p', (value) => {
    expect(() => getJwtSecret(config(value))).toThrow('JWT_SECRET');
  });

  it('accepts a long enough secret, without surrounding whitespace', () => {
    expect(
      getJwtSecret(
        config(` ${strong}
`),
      ),
    ).toBe(strong);
  });

  // Uses AuthModule's real JwtModule import, without the rest of the module
  // (which needs a database).
  const boot = () => {
    const jwtModule = (
      Reflect.getMetadata('imports', AuthModule) as any[]
    ).find((i) => i?.module === JwtModule);
    return Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        jwtModule,
      ],
      providers: [JwtStrategy, { provide: UsersService, useValue: {} }],
    }).compile();
  };

  it('signs and verifies with the same configured secret', async () => {
    process.env.JWT_SECRET = strong;
    const module = await boot();

    const token = module.get(JwtService).sign({ sub: 'user-1' });
    // passport-jwt keeps the secret in this undeclared internal: the only way
    // to read the one the strategy really verifies with.
    const strategy = module.get(JwtStrategy);
    const strategySecret = await new Promise<string>((resolve) =>
      strategy['_secretOrKeyProvider'](
        null,
        token,
        (_err: unknown, key: string) => resolve(key),
      ),
    );

    await expect(
      new JwtService({}).verifyAsync(token, { secret: strategySecret }),
    ).resolves.toMatchObject({ sub: 'user-1' });
    await expect(
      new JwtService({}).verifyAsync(token, { secret: 'supersecretkey' }),
    ).rejects.toThrow();
  });

  it('does not start with the old weak secret', async () => {
    process.env.JWT_SECRET = 'supersecretkey';

    await expect(boot()).rejects.toThrow('JWT_SECRET');
  });
});
