import {
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from './password.schema';
import { checkForm } from '../../forms/field-issues';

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

describe('new password upper bound', () => {
  const reset = (newPassword: string) =>
    resetPasswordSchema.safeParse({ token: 't-1', newPassword });

  it('accepts 72 bytes, all of which bcrypt reads', () => {
    expect(reset('a'.repeat(72)).success).toBe(true);
    // 36 × "è" (2 bytes each) = 72 bytes.
    expect(reset('è'.repeat(36)).success).toBe(true);
  });

  it.each([
    ['73 ASCII characters', 'a'.repeat(73)],
    ['37 accented letters (74 bytes)', 'è'.repeat(37)],
    ['19 emoji (76 bytes)', '🔒'.repeat(19)],
  ])('rejects %s as too_big with max 72', (_case, newPassword) => {
    expect(reset(newPassword).error?.issues).toEqual([
      expect.objectContaining({
        code: 'too_big',
        path: ['newPassword'],
        maximum: 72,
      }),
    ]);
  });

  it('applies to the password set by a change too, not the current one', () => {
    const long = 'a'.repeat(100);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: long,
        newPassword: 'password1',
      }).success,
    ).toBe(true);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'old',
        newPassword: long,
      }).success,
    ).toBe(false);
  });

  it('is reported to a form as tooLong with its maximum', () => {
    expect(
      checkForm(resetPasswordSchema, {
        token: 't-1',
        newPassword: 'a'.repeat(73),
      }).issues,
    ).toEqual({ newPassword: { kind: 'tooLong', max: 72 } });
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
