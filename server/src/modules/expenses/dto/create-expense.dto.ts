export class CreateExpenseRequestDto {
    /** Never honored on create — ExpensesService.createExpense always
     * generates its own id. Accepting a client-supplied id here would let a
     * request silently UPDATE an existing row (by primary key) instead of
     * inserting a new one; see the security note there. Kept on the DTO
     * only so a client that sends one gets a normal (ignored) create rather
     * than a validation error. */
    id?: string;
    description: string;
    ownerId: string;
    categoryId: string;
    amount: number;
    isIncome?: boolean;
    /** Optional — omitted, null, or blank falls back to the owner's own
     * currency (create) or the expense's current currency (update); see
     * CurrenciesService.resolveCurrencyId. Never persisted as-is when
     * blank: expenses.currency_id is a NOT NULL FK to currencies.id. */
    currencyId?: string | null;
    date: string;
    budgetId?: string | null;
    walletId?: string | null;
}