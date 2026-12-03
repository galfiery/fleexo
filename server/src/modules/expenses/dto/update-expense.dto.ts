/**
 * Deliberately its own shape — NOT `extends CreateExpenseRequestDto` —
 * because that would inherit `ownerId: string` (required) and `id?:
 * string` as part of the update contract. Neither belongs there: ownership
 * of an existing expense is derived solely from the authenticated JWT user
 * (see ExpensesController.update -> ExpensesService.updateExpense), never
 * from the request body, and the primary key is fixed by the `:id` route
 * param. Every field below is what ExpenseForm/IncomeForm's buildDto()
 * actually lets a user change; ExpensesService.updateExpense applies each
 * one individually rather than merging the whole body onto the entity —
 * see that method for why (production incident: a stray `ownerId` in the
 * request body reached expenses.owner_id via a blanket Object.assign and
 * failed expense_owner_fk).
 */
export class UpdateExpenseRequestDto {
    description?: string;
    categoryId?: string;
    amount?: number;
    isIncome?: boolean;
    /** Optional — omitted, null, or blank keeps the expense's current
     * currency; see ExpensesService.resolveCurrencyId. Never persisted
     * as-is when blank: expenses.currency_id is a NOT NULL FK to
     * currencies.id. */
    currencyId?: string | null;
    date?: string;
    budgetId?: string | null;
    walletId?: string | null;
}
