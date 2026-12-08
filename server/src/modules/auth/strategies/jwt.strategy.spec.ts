import { UnauthorizedException } from '@nestjs/common';
import { AuthController } from '../auth.controller';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy.validate', () => {
  /** `version`: the user's token_version, or null for no active user. */
  const build = (version: number | null) => {
    const usersService = {
      getActiveTokenVersion: jest.fn().mockResolvedValue(version),
    };
    const strategy = new JwtStrategy(
      { get: () => 'x'.repeat(32) } as any,
      usersService as any,
    );
    return { strategy, usersService };
  };

  it("accepts a token signed with the user's current version", async () => {
    const { strategy, usersService } = build(2);

    await expect(
      strategy.validate({ sub: 'user-1', email: 'a@b.c', tv: 2 }),
    ).resolves.toEqual({ id: 'user-1', email: 'a@b.c' });
    expect(usersService.getActiveTokenVersion).toHaveBeenCalledWith('user-1');
  });

  it('rejects a token signed with an older version', async () => {
    const { strategy } = build(3);

    await expect(
      strategy.validate({ sub: 'user-1', email: 'a@b.c', tv: 2 }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('accepts a token issued before versions existed while the user is at 0', async () => {
    const { strategy } = build(0);

    await expect(
      strategy.validate({ sub: 'user-1', email: 'a@b.c' }),
    ).resolves.toEqual({ id: 'user-1', email: 'a@b.c' });
  });

  it('rejects a token issued before versions existed once the version moved', async () => {
    const { strategy } = build(1);

    await expect(
      strategy.validate({ sub: 'user-1', email: 'a@b.c' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects the token of a deleted or deactivated user', async () => {
    const { strategy } = build(null);

    await expect(
      strategy.validate({ sub: 'user-1', email: 'a@b.c', tv: 0 }),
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
