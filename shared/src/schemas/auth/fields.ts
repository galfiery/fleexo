import { z } from 'zod';
import {
  EMAIL_PATTERN,
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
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

/** A password being set (registration, reset, change). */
export const newPassword = z.string().min(MIN_PASSWORD_LENGTH);

/** A password being checked against the stored one: no rule but presence. */
export const currentPassword = z.string().min(1);

export const personName = z.string().trim().min(1).max(MAX_NAME_LENGTH);
