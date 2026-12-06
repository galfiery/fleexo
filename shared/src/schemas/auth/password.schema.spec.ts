import {
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from './password.schema';

describe('forgotPasswordSchema', () => {
  it('normalizes the email without checking its format', () => {
    expect(forgotPasswordSchema.parse({ email: ' Mario ' })).toEqual({
      email: 'mario',
    });
  });

  it.each([{}, { email: '' }, { email: { $ne: '' } }])('rejects %p', (body) => {
    expect(forgotPasswordSchema.safeParse(body).success).toBe(false);
  });
});

describe('resetPasswordSchema', () => {
  it('accepts a token and a new password', () => {
    expect(
      resetPasswordSchema.parse({ token: ' t-1 ', newPassword: 'password1' }),
    ).toEqual({ token: 't-1', newPassword: 'password1' });
  });

  it.each([
    ['a missing token', { newPassword: 'password1' }, 'token'],
    ['a blank token', { token: ' ', newPassword: 'password1' }, 'token'],
    ['a short password', { token: 't-1', newPassword: 'short' }, 'newPassword'],
  ])('rejects %s', (_case, body, field) => {
    expect(
      resetPasswordSchema.safeParse(body).error?.issues.map((i) => i.path),
    ).toEqual([[field]]);
  });
});

describe('changePasswordSchema', () => {
  it('checks only the presence of the current password', () => {
    expect(
      changePasswordSchema.parse({
        currentPassword: 'old',
        newPassword: 'password1',
      }),
    ).toEqual({ currentPassword: 'old', newPassword: 'password1' });
  });

  it.each([
    [
      'an empty current password',
      { currentPassword: '', newPassword: 'password1' },
    ],
    ['a short new password', { currentPassword: 'old', newPassword: 'short' }],
    [
      'a number as new password',
      { currentPassword: 'old', newPassword: 12345678 },
    ],
  ])('rejects %s', (_case, body) => {
    expect(changePasswordSchema.safeParse(body).success).toBe(false);
  });
});
