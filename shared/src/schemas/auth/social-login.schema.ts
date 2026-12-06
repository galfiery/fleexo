import { z } from 'zod';
import { MAX_NAME_LENGTH } from '../../constants/auth';

/** A token from Google or Apple, checked with the provider by the server. */
const providerToken = z.string().trim().min(1);

/**
 * A name Apple gives only on the first sign-in. The app sends undefined
 * when there is none; null or an empty string mean the same.
 */
const appleName = z
  .string()
  .trim()
  .max(MAX_NAME_LENGTH)
  .nullish()
  .transform((name) => name || undefined);

/** POST /auth/google. */
export const googleLoginSchema = z.object({ idToken: providerToken });

/** POST /auth/apple. */
export const appleLoginSchema = z.object({
  identityToken: providerToken,
  firstName: appleName,
  lastName: appleName,
});

export type GoogleLoginInput = z.infer<typeof googleLoginSchema>;
export type GoogleLoginRequest = z.input<typeof googleLoginSchema>;
export type AppleLoginInput = z.infer<typeof appleLoginSchema>;
export type AppleLoginRequest = z.input<typeof appleLoginSchema>;
