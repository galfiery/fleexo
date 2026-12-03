export interface CreateExpenseGroupRequestDto {
  categoryId: string;
  amount: number;
  description: string;
  currencyId: string;
  date: string;
  ownerId: string;
  splitByUsersIds: string[];
}
