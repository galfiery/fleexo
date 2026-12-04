import { UnauthorizedException } from '@nestjs/common';
import { AuthController } from '../auth.controller';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy.validate', () => {
  const build = (active: boolean) =>
    new JwtStrategy(
      { get: () => 'x'.repeat(32) } as any,
      {
        isActiveUser: jest.fn().mockResolvedValue(active),
      } as any,
    );

  it('accepts the token of an active user', async () => {
    await expect(
      build(true).validate({ sub: 'user-1', email: 'a@b.c' }),
    ).resolves.toEqual({
      id: 'user-1',
      email: 'a@b.c',
    });
  });

  it('rejects the token of a deleted or deactivated user', async () => {
    await expect(
      build(false).validate({ sub: 'user-1', email: 'a@b.c' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});

describe('AuthController.deleteAccount', () => {
  it('reports a failed deletion instead of leaving it unhandled', async () => {
    const controller = new AuthController({
      deleteAccount: jest.fn().mockRejectedValue(new Error('db')),
    } as any);

    await expect(
      controller.deleteAccount({ id: 'user-1' } as any),
    ).rejects.toThrow('db');
  });
});
