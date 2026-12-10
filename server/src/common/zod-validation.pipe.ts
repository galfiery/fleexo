import { BadRequestException, PipeTransform } from '@nestjs/common';
import { fieldIssueOf } from '@fleexo/shared';
import type { FieldIssue } from '@fleexo/shared';
import type { z } from 'zod';

/**
 * One entry of `errors` in a 400 response. `message` is Zod's, in English,
 * for logs; a client that shows the error translates `kind` instead, with
 * `min`/`max` as parameters, like the app's forms do with checkForm.
 */
export interface ValidationErrorItem extends FieldIssue {
  path: string;
  code: string;
  message: string;
}

/**
 * Checks a request body against a Zod schema, per route:
 * `@ZodBody(schema) body: SchemaInput` (see zod-body.decorator.ts).
 *
 * Returns the parsed value, so keys the schema does not declare are dropped
 * (Zod objects strip them by default). Any other body answers
 * 400 `{ statusCode, message: 'Validation failed', errors }`.
 * Only the shape of the input is checked here: ownership and business
 * rules stay in the services.
 */
export class ZodValidationPipe<
  Schema extends z.ZodType,
> implements PipeTransform<unknown, z.output<Schema>> {
  constructor(private readonly schema: Schema) {}

  transform(value: unknown): z.output<Schema> {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    throw new BadRequestException({
      statusCode: 400,
      message: 'Validation failed',
      errors: toValidationErrors(result.error, value),
    });
  }
}

/** The value found at `path` in `input`, if any. */
function valueAt(input: unknown, path: readonly PropertyKey[]): unknown {
  let value = input;
  for (const key of path) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<PropertyKey, unknown>)[key];
  }
  return value;
}

/**
 * The issues of a failed parse of `input`, one entry each, as a 400 lists
 * them.
 */
export function toValidationErrors(
  error: z.ZodError,
  input: unknown,
): ValidationErrorItem[] {
  return error.issues.map((issue) => ({
    // Keys may be symbols, which join() cannot turn into strings.
    path: issue.path.map(String).join('.'),
    code: issue.code,
    message: issue.message,
    ...fieldIssueOf(issue, valueAt(input, issue.path)),
  }));
}
