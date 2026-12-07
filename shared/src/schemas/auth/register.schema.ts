import { z } from 'zod';
import { newAccountEmail, newPassword, personName } from './fields';

/**
 * Body of POST /auth/register/send-verification. Only the email is used to
 * send the code, but the whole form is checked here, so the user hears about
 * a problem before waiting for an email. Older apps also send googleId and
 * appleId (null): they are dropped, social ids never come from a body.
 */
export const registerSchema = z.object({
  firstName: personName,
  lastName: personName,
  email: newAccountEmail,
  password: newPassword,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterRequest = z.input<typeof registerSchema>;

/** Body of POST /auth/register/verify: the same form plus the emailed code. */
export const verifyRegistrationSchema = registerSchema.extend({
  token: z.string().trim().min(1),
});

export type VerifyRegistrationInput = z.infer<typeof verifyRegistrationSchema>;
export type VerifyRegistrationRequest = z.input<
  typeof verifyRegistrationSchema
>;
