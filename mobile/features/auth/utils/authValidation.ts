import type { IssueKind } from "@fleexo/shared";

// The other auth rules (required fields, email format, password length) come
// from the shared schemas, through checkForm and utils/formErrors.
export type ConfirmPasswordError = "required" | "mismatch";

/** The "repeat password" field exists only in the app, so the schemas don't check it. */
export function confirmPasswordError(
  password: string,
  confirm: string,
): ConfirmPasswordError | undefined {
  if (!confirm) return "required";
  if (password !== confirm) return "mismatch";
  return undefined;
}

/**
 * i18n keys for a new password field (reset and change password), by issue
 * of the shared password rule: pass them to formErrors under the field.
 */
export const NEW_PASSWORD_MESSAGES = {
  required: "forms.password.validation.newRequired",
  tooShort: "forms.password.validation.minLength",
} as const satisfies Partial<Record<IssueKind, string>>;

/** i18n keys for the "repeat password" field, by confirmPasswordError. */
export const CONFIRM_PASSWORD_MESSAGES = {
  required: "forms.password.validation.confirmRequired",
  mismatch: "forms.password.validation.mismatch",
} as const satisfies Record<ConfirmPasswordError, string>;
