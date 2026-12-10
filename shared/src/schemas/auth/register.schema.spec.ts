import { registerSchema, verifyRegistrationSchema } from './register.schema';

const form = {
  firstName: 'Mario',
  lastName: 'Rossi',
  email: 'mario@example.com',
  password: 'password1',
};

const issuePaths = (input: unknown) =>
  registerSchema.safeParse(input).error?.issues.map((issue) => issue.path);

describe('registerSchema', () => {
  it('accepts the form the app sends', () => {
    expect(registerSchema.parse(form)).toEqual(form);
  });

  it('drops googleId and appleId sent by older apps', () => {
    expect(
      registerSchema.parse({ ...form, googleId: null, appleId: 'apple-1' }),
    ).toEqual(form);
  });

  it('trims names and normalizes the email', () => {
    expect(
      registerSchema.parse({
        ...form,
        firstName: ' Mario ',
        lastName: ' Rossi ',
        email: ' Mario@Example.COM ',
      }),
    ).toMatchObject({
      firstName: 'Mario',
      lastName: 'Rossi',
      email: 'mario@example.com',
    });
  });

  it('accepts every address the app accepts', () => {
    for (const email of ['a@b.c', 'josé@dominio.it', 'x+tag@mail.co.uk']) {
      expect(registerSchema.safeParse({ ...form, email }).success).toBe(true);
    }
  });

  it.each(['mario', 'mario@example', 'ma rio@example.com', '@example.com'])(
    'rejects %p as email',
    (email) => {
      expect(issuePaths({ ...form, email })).toEqual([['email']]);
    },
  );

  it('rejects a password shorter than 8 characters', () => {
    expect(issuePaths({ ...form, password: '1234567' })).toEqual([
      ['password'],
    ]);
  });

  it('rejects blank names and names longer than the column', () => {
    expect(issuePaths({ ...form, firstName: '  ' })).toEqual([['firstName']]);
    expect(issuePaths({ ...form, lastName: 'x'.repeat(151) })).toEqual([
      ['lastName'],
    ]);
  });

  it('rejects an email longer than the column', () => {
    expect(
      registerSchema.safeParse({ ...form, email: `${'x'.repeat(250)}@a.it` })
        .success,
    ).toBe(true); // 255 characters: the limit
    const email = `${'x'.repeat(251)}@a.it`;
    expect(issuePaths({ ...form, email })).toEqual([['email']]);
  });

  it('reports every missing field', () => {
    expect(issuePaths({})).toEqual([
      ['firstName'],
      ['lastName'],
      ['email'],
      ['password'],
    ]);
  });
});

describe('verifyRegistrationSchema', () => {
  it('adds the trimmed code to the form', () => {
    expect(
      verifyRegistrationSchema.parse({ ...form, token: ' 123456 ' }),
    ).toEqual({ ...form, token: '123456' });
  });

  it.each([undefined, '', '  ', 123456])('rejects %p as code', (token) => {
    expect(verifyRegistrationSchema.safeParse({ ...form, token }).success).toBe(
      false,
    );
  });
});
