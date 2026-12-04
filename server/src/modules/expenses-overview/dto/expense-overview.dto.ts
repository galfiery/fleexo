import { ExpenseCategoryBase } from 'src/modules/expense-categories/dto/expense-category.dto';
import { ExpenseBase } from 'src/modules/expenses/dto/expense.dto';

export class StatisticsRangeFilter {
  start: Date | null;
  end: Date | null;
  format: 'week' | 'month' | 'year';
}

export interface ExpenseCategoryStatistics extends ExpenseCategoryBase {
  totalAmount: number;
  expenseCount: number;
}

export interface ExpensesStatistics {
  rangePeriods: string[];
  rangeExpensesTotalAmounts: number[];
  rangeExpensesTotalIncomes: number[];
  rangeFilters: StatisticsRangeFilter[];
}

export interface ExpensesStatisticsOverview {
  rangeBudgetAmount: number;
  rangeTotalExpensesAmount: number;
  rangeTotalIncomesAmount: number;
  expenseCategories: ExpenseCategoryStatistics[];
  expensesStatistics: ExpensesStatistics;
  filterRange: StatisticsRangeFilter;
  expenses: ExpenseBase[];
}
