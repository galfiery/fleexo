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

export interface CreateRecurringTransactionRequestDto {
  description?: string;
  categoryId: string;
  amount: number;
  isIncome?: boolean;
  // Optional on the wire so an unloaded user.currency can't produce a
  // literal "" — but genuinely required by the backend, which rejects a
  // missing/invalid value outright (no owner-currency fallback exists for
  // recurring transactions). See TransactionForm's buildDto.
  currencyId?: string;
  walletId?: string | null;
  budgetId?: string | null;
  date: string;
  frequency: RecurrenceFrequency;
}

export interface UpdateRecurringTransactionRequestDto {
  description?: string;
  categoryId?: string;
  amount?: number;
  currencyId?: string;
  walletId?: string | null;
  budgetId?: string | null;
  frequency?: RecurrenceFrequency;
  date?: string;
}
