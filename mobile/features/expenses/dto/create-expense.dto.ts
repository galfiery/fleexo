export interface CreateExpenseRequestDto {
  id?: string;
  description: string;
  ownerId: string;
  categoryId: string;
  amount: number;
  isIncome?: boolean;
  // Optional — omit rather than send "" when the user's own currency
  // hasn't loaded yet; the backend falls back to the owner's currency on
  // create. See TransactionForm's buildDto.
  currencyId?: string;
  date: string;
  groupId?: string;
}
