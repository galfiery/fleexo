import { z } from 'zod';

/**
 * Body of POST /auth/login. It checks types and presence only: the email
 * format and the password length are not enforced here, so that accounts
 * created under older rules can still sign in. Unknown keys are dropped.
 */
export const loginSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

export type LoginInput = z.infer<typeof loginSchema>;
