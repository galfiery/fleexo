import { createJwtPayload, tokenVersionOf } from './jwt-payload';

describe('createJwtPayload', () => {
  it('signs the user id, email and token version', () => {
    expect(
      createJwtPayload({ id: 'user-1', email: 'ada@example.com' }, 4),
    ).toEqual({ sub: 'user-1', email: 'ada@example.com', tv: 4 });
  });
});

describe('tokenVersionOf', () => {
  it('reads the version a token was signed with', () => {
    expect(tokenVersionOf({ sub: 'user-1', email: 'a@b.c', tv: 4 })).toBe(4);
  });

  it('counts a token from before the claim existed as version 0', () => {
    expect(tokenVersionOf({ sub: 'user-1', email: 'a@b.c' })).toBe(0);
  });
});
