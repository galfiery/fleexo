/**
 * Whether `value` can key a TypeORM lookup: a non-blank string. TypeORM
 * drops undefined and null from `where`, so a missing key would match any
 * row instead of none.
 *
 * Services trust the body their route's schema has parsed (types, trimming,
 * lengths) and don't check it again. This guard is the one exception: it
 * protects a lookup by a secret (a reset token, a verification code), where
 * a missing key would be a way in, not just a bad request.
 */
export const isLookupKey = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';
