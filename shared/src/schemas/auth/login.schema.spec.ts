import { loginSchema } from './login.schema';

describe('loginSchema', () => {
  it('accepts an email and a password', () => {
    const result = loginSchema.safeParse({ email: 'a@b.c', password: 'x' });

    expect(result).toEqual({
      success: true,
      data: { email: 'a@b.c', password: 'x' },
    });
  });

  it('trims and lowercases the email, not the password', () => {
    expect(
      loginSchema.parse({ email: '  Mario@Example.COM ', password: ' Pw ' }),
    ).toEqual({ email: 'mario@example.com', password: ' Pw ' });
  });

  it('does not check the email format, for accounts made under older rules', () => {
    expect(
      loginSchema.safeParse({ email: 'mario', password: 'x' }).success,
    ).toBe(true);
  });

  it('rejects a blank email', () => {
    expect(loginSchema.safeParse({ email: '   ', password: 'x' }).success).toBe(
      false,
    );
  });

  it('drops unknown keys', () => {
    const result = loginSchema.parse({
      email: 'a@b.c',
      password: 'x',
      role: 'admin',
    });

    expect(result).toEqual({ email: 'a@b.c', password: 'x' });
  });

  it('accepts passwords shorter than the registration minimum', () => {
    expect(loginSchema.safeParse({ email: 'a', password: '1' }).success).toBe(
      true,
    );
  });

  it.each([
    ['a missing email', { password: 'x' }, 'email'],
    ['an empty email', { email: '', password: 'x' }, 'email'],
    ['a missing password', { email: 'a@b.c' }, 'password'],
    ['an empty password', { email: 'a@b.c', password: '' }, 'password'],
    ['an object as email', { email: { $ne: '' }, password: 'x' }, 'email'],
    ['an array as password', { email: 'a@b.c', password: ['x'] }, 'password'],
  ])('rejects %s', (_case, input, field) => {
    const result = loginSchema.safeParse(input);

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
  });

  it.each([null, 'a@b.c', ['a@b.c', 'x']])('rejects %p as body', (input) => {
    expect(loginSchema.safeParse(input).success).toBe(false);
  });
});
