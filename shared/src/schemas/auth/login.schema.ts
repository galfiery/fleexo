import { z } from 'zod';
import { accountEmail, currentPassword } from './fields';

/**
 * Body of POST /auth/login. The email is trimmed and lowercased but its
 * format and the password length are not enforced, so that accounts created
 * under older rules can still sign in. Unknown keys are dropped.
 */
export const loginSchema = z.object({
  email: accountEmail,
  password: currentPassword,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type LoginRequest = z.input<typeof loginSchema>;
