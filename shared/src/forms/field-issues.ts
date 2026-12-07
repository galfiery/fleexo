import type { z } from 'zod';

/**
 * What is wrong with a form field, in words a form can translate: the app
 * maps each kind to a message, with `min`/`max` as its parameters.
 */
export type IssueKind =
  | 'required'
  | 'tooShort'
  | 'tooLong'
  | 'outOfRange'
  | 'invalid';

export interface FieldIssue {
  kind: IssueKind;
  /** Lower bound of a tooShort or outOfRange issue. */
  min?: number;
  /** Upper bound of a tooLong or outOfRange issue. */
  max?: number;
}

export type FieldIssues<Values> = Partial<
  Record<Extract<keyof Values, string>, FieldIssue>
>;

export type FormCheck<S extends z.ZodType> =
  | { data: z.output<S>; issues: FieldIssues<z.input<S>> }
  | { data: undefined; issues: FieldIssues<z.input<S>> };

const isEmpty = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

const toNumber = (bound: unknown): number | undefined =>
  typeof bound === 'number' || typeof bound === 'bigint'
    ? Number(bound)
    : undefined;

/**
 * What one Zod issue means for the field it is about, given the field's
 * value: the same description checkForm gives a form, and the server adds to
 * each error of a 400.
 */
export function fieldIssueOf(
  issue: z.core.$ZodIssue,
  value: unknown,
): FieldIssue {
  // An empty field is "required" whatever the rule it broke: an empty
  // password fails min(8), but the form should say it is missing.
  if (isEmpty(value)) return { kind: 'required' };

  if (issue.code === 'too_small') {
    const min = toNumber(issue.minimum);
    return issue.origin === 'number' || issue.origin === 'int'
      ? { kind: 'outOfRange', min }
      : { kind: 'tooShort', min };
  }
  if (issue.code === 'too_big') {
    const max = toNumber(issue.maximum);
    return issue.origin === 'number' || issue.origin === 'int'
      ? { kind: 'outOfRange', max }
      : { kind: 'tooLong', max };
  }
  return { kind: 'invalid' };
}

/**
 * Checks form values with a shared schema and gives the first issue of each
 * top-level field, so a form validates with the same rules as the server.
 * `data` is the parsed body when the values are valid.
 */
export function checkForm<S extends z.ZodType>(
  schema: S,
  values: z.input<S>,
): FormCheck<S> {
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data, issues: {} };

  const issues: Record<string, FieldIssue> = {};
  const fields = (values ?? {}) as Record<string, unknown>;
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field in issues) continue;
    issues[field] = fieldIssueOf(issue, fields[field]);
  }
  return { data: undefined, issues };
}
