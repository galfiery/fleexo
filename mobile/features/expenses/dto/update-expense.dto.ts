// Deliberately has no `ownerId` — ownership of an existing expense is
// derived server-side from the authenticated user, never from the request
// body (see ExpensesService.updateExpense). TransactionForm strips
// it out of buildDto()'s output before sending an update for the same
// reason. No `groupId` either — this endpoint is for a personal expense
// edit; it never moves an expense into/out of a group.
export interface UpdateExpenseRequestDto {
  description?: string;
  categoryId?: string;
  amount?: number;
  isIncome?: boolean;
  // Optional — omit rather than send "" when the user's own currency
  // hasn't loaded yet; the backend keeps the expense's current currency
  // when this is omitted/blank instead of clearing it. See
  // TransactionForm's buildDto.
  currencyId?: string;
  date?: string;
  budgetId?: string | null;
  walletId?: string | null;
}
