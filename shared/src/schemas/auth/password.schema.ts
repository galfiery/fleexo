import { z } from 'zod';
import { accountEmail, currentPassword, newPassword } from './fields';

/** Body of POST /auth/forgot-password. */
export const forgotPasswordSchema = z.object({
  email: accountEmail,
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ForgotPasswordRequest = z.input<typeof forgotPasswordSchema>;

/** Body of POST /auth/reset-password: the token comes from the emailed link. */
export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1),
  newPassword,
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ResetPasswordRequest = z.input<typeof resetPasswordSchema>;

/** Body of PUT /auth/change-password, for a signed-in user. */
export const changePasswordSchema = z.object({
  currentPassword,
  newPassword,
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ChangePasswordRequest = z.input<typeof changePasswordSchema>;
