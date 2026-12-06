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
