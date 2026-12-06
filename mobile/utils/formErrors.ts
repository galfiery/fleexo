import type { FieldIssue, IssueKind } from "@fleexo/shared";
import type { TFunction } from "i18next";

/** Message for each kind of issue when the form gives none for the field. */
const DEFAULT_KEYS: Record<IssueKind, string> = {
  required: "validation.required",
  tooShort: "validation.tooShort",
  tooLong: "validation.tooLong",
  outOfRange: "validation.outOfRange",
  invalid: "validation.invalid",
};

/** Per-field i18n keys, e.g. `{ email: { required: "pages.register.emailRequired" } }`. */
export type FieldMessages<F extends string> = Partial<
  Record<F, Partial<Record<IssueKind, string>>>
>;

/**
 * Turns the issues of `checkForm` (from @fleexo/shared) into translated
 * messages, one per field. `min` and `max` are passed to the message.
 */
export function formErrors<F extends string>(
  issues: Partial<Record<F, FieldIssue>>,
  t: TFunction,
  messages: FieldMessages<F> = {},
): Partial<Record<F, string>> {
  const errors: Partial<Record<F, string>> = {};
  for (const field of Object.keys(issues) as F[]) {
    const issue = issues[field];
    if (!issue) continue;
    const key = messages[field]?.[issue.kind] ?? DEFAULT_KEYS[issue.kind];
    errors[field] = t(key, { min: issue.min, max: issue.max });
  }
  return errors;
}
