import { ExpenseCategoryBase } from "./expense-category.dto";

export type RecurrenceFrequency = "daily" | "weekly" | "monthly";

export interface RecurringTransactionBase {
  id: string;
  categoryId: string;
  category?: ExpenseCategoryBase;
  description?: string;
  amount: number;
  isIncome: boolean;
  currencyId: string;
  walletId?: string;
  groupId?: string;
  budgetId?: string;
  frequency: RecurrenceFrequency;
  startDate: string;
  nextOccurrenceDate: string;
  isActive: boolean;
  createdAt: string;
}
