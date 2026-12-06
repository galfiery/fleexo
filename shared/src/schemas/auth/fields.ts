import { z } from 'zod';
import {
  EMAIL_PATTERN,
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
} from '../../constants/auth';

/**
 * An email that identifies an existing account (login, forgot password):
 * normalized like the stored ones, but not checked for format, so accounts
 * created under older rules are still found.
 */
export const accountEmail = z.string().trim().toLowerCase().min(1);

/** An email for a new account: normalized, then checked for format. */
export const newAccountEmail = accountEmail.pipe(
  z.string().max(MAX_EMAIL_LENGTH).regex(EMAIL_PATTERN),
);

/** Size of a string in UTF-8, without TextEncoder (not in every runtime). */
const utf8Length = (text: string): number => {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
};

/**
 * A password being set (registration, reset, change). Its upper bound is
 * in bytes, what bcrypt reads; it is reported as a too_big issue, so a form
 * shows it like any other length limit.
 */
export const newPassword = z
  .string()
  .min(MIN_PASSWORD_LENGTH)
  .superRefine((password, ctx) => {
    if (utf8Length(password) > MAX_PASSWORD_BYTES) {
      ctx.addIssue({
        code: 'too_big',
        origin: 'string',
        maximum: MAX_PASSWORD_BYTES,
        inclusive: true,
        input: password,
        message: `Must be at most ${MAX_PASSWORD_BYTES} bytes`,
      });
    }
  });

/** A password being checked against the stored one: no rule but presence. */
export const currentPassword = z.string().min(1);

export const personName = z.string().trim().min(1).max(MAX_NAME_LENGTH);
