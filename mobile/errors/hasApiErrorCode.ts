import type { AuthErrorCode } from "@fleexo/shared";
import { AppError } from "./AppError";

/**
 * Whether the error is the server's 400 with this `code`: a case the screen
 * shows its own message for (see AUTH_ERROR_CODES in @fleexo/shared).
 */
export function hasApiErrorCode(error: unknown, code: AuthErrorCode): boolean {
  if (!(error instanceof AppError) || error.status !== 400) return false;
  const details = error.details as { code?: unknown } | undefined;
  return details?.code === code;
}
