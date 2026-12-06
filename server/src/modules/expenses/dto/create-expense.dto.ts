export class CreateExpenseRequestDto {
  /** Ignored: createExpense always generates the id. Kept so a client that
   * sends one still gets a normal create. */
  id?: string;
  description: string;
  ownerId: string;
  categoryId: string;
  amount: number;
  isIncome?: boolean;
  /** Omitted, null or blank falls back to the owner's currency (see
   * CurrenciesService.resolveCurrencyId). */
  currencyId?: string | null;
  date: string;
  budgetId?: string | null;
  walletId?: string | null;
}
