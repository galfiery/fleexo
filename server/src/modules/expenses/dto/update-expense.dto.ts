/**
 * Its own shape, not `extends CreateExpenseRequestDto`: `id` and `ownerId`
 * don't belong in an update. The id comes from the route and ownership from
 * the authenticated user; ExpensesService.updateExpense reads only these
 * fields (see applyPatch).
 */
export class UpdateExpenseRequestDto {
  description?: string;
  categoryId?: string;
  amount?: number;
  isIncome?: boolean;
  /** Omitted, null or blank keeps the current currency (see
   * CurrenciesService.resolveCurrencyId). */
  currencyId?: string | null;
  date?: string;
  budgetId?: string | null;
  walletId?: string | null;
}
