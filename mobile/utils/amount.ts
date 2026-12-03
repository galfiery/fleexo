/**
 * Parses a locale-typed amount string (comma or dot decimal separator, e.g.
 * from AmountInput) into a number. Invalid input normalizes to 0, matching
 * every existing call site's `Number(x) || 0` fallback.
 */
export function parseDecimalAmount(value: string): number {
  const parsed = Number(value.replace(",", "."));
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Formats a numeric amount for editing in an AmountInput field
 * (2 decimals, comma separator) — the inverse of parseDecimalAmount.
 */
export function formatAmountForEdit(amount: number): string {
  return Number(amount).toFixed(2).replace(".", ",");
}
