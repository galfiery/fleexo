import { appleLoginSchema, googleLoginSchema } from './social-login.schema';

describe('googleLoginSchema', () => {
  it('keeps only the token', () => {
    expect(googleLoginSchema.parse({ idToken: 'abc', email: 'x' })).toEqual({
      idToken: 'abc',
    });
  });

  it.each([{}, { idToken: ' ' }, { idToken: 42 }])('rejects %p', (body) => {
    expect(googleLoginSchema.safeParse(body).success).toBe(false);
  });
});

describe('appleLoginSchema', () => {
  it('accepts the first sign-in, with names', () => {
    expect(
      appleLoginSchema.parse({
        identityToken: 'abc',
        firstName: ' Mario ',
        lastName: 'Rossi',
      }),
    ).toEqual({ identityToken: 'abc', firstName: 'Mario', lastName: 'Rossi' });
  });

  it.each([
    ['missing', {}],
    ['null', { firstName: null, lastName: null }],
    ['empty', { firstName: '', lastName: ' ' }],
  ])('treats %s names as none', (_case, names) => {
    expect(appleLoginSchema.parse({ identityToken: 'abc', ...names })).toEqual({
      identityToken: 'abc',
      firstName: undefined,
      lastName: undefined,
    });
  });

  it.each([
    {},
    { identityToken: '' },
    { identityToken: 'abc', firstName: 'x'.repeat(151) },
    { identityToken: 'abc', lastName: 7 },
  ])('rejects %p', (body) => {
    expect(appleLoginSchema.safeParse(body).success).toBe(false);
  });
});
