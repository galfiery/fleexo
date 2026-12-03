export interface Expense {
  id: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  createdAt: string;
  date: string;
  isRecurring?: boolean;
  paidBy?: string;
  splitBetween?: string[];
}

export interface ExpenseCategory {
  id: string;
  code: string;
  description: string;
  icon: string;
  color: string;
  // See ExpenseCategoryBase.locked — backend-computed, never re-derived here.
  locked?: boolean;
}

export interface ExpenseCategoryStats extends ExpenseCategory {
  totalAmount: number;
  expenseCount?: number;
}

export interface ExpenseStatus {
  id: string;
  code: string;
}
