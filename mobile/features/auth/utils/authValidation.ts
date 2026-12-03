export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email);
}

export type PasswordError = "required" | "tooShort";
export type ConfirmPasswordError = "required" | "mismatch";

export function validatePasswordPair(password: string, confirm: string) {
  let passwordError: PasswordError | undefined;
  if (!password) passwordError = "required";
  else if (password.length < MIN_PASSWORD_LENGTH) passwordError = "tooShort";

  let confirmError: ConfirmPasswordError | undefined;
  if (!confirm) confirmError = "required";
  else if (password !== confirm) confirmError = "mismatch";

  return { password: passwordError, confirm: confirmError };
}
