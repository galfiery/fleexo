/** MySQL's error for a row breaking a unique index, raw or wrapped by TypeORM. */
export function isDuplicateKeyError(err: unknown): boolean {
  const e = err as { code?: unknown; driverError?: { code?: unknown } } | null;
  return e?.code === 'ER_DUP_ENTRY' || e?.driverError?.code === 'ER_DUP_ENTRY';
}
