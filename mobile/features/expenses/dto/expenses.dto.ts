import { UserBase, UserDetail } from "@/features/auth/dto/user.dto";
import { RecurrenceFrequency } from "./recurring-transaction.dto";
import { ExpenseCategoryBase } from "./expense-category.dto";

export interface ExpenseBase {
  id: string;
  description?: string;
  amount: number;
  isIncome?: boolean;
  walletId?: string;
  walletTitle?: string;
  budgetId: string;
  date: string;
  category: ExpenseCategoryBase;
  isRecurrent?: boolean;
  recurringTransactionId?: string;
  recurringFrequency?: RecurrenceFrequency;
  /** Undefined when not part of any recurring series, 'active'/'paused'
   * otherwise — drives the recurring pulse-dot indicator. */
  recurringStatus?: "active" | "paused";
}

export interface ExpenseDetail {
  id: string;
  description?: string;
  amount: number;
  date: string;
  categoryId: string;
  currencyId: string;
  groupId: string;
  budgetId: string;
  walletId?: string;
  createdAt: Date;
  isIncome?: boolean;
  isRecurrent: boolean;
  recurringTransactionId?: string;
  recurringFrequency?: RecurrenceFrequency;
  recurringStatus?: "active" | "paused";
}

export interface ExpenseGroupBase extends ExpenseBase {
  owner: UserDetail;
  members: number;
}

export interface ExpenseGroupDetail {
  id: string;
  description?: string;
  amount: number;
  date: string;
  isIncome?: boolean;
  category: ExpenseCategoryBase;
  owner: UserBase;
  groupUsers: UserBase[];
  recurringStatus?: "active" | "paused";
}
