import { ExpenseCategoryBase } from "./expense-category.dto";
import { ExpenseBase } from "./expenses.dto";

export enum StatisticsFormat {
  WEEK = "week",
  MONTH = "month",
  YEAR = "year",
}

export interface StatisticsRangeFilter {
  start: Date | null;
  end: Date | null;
  format: StatisticsFormat;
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
  rangeTotalExpensesAmount: number;
  rangeTotalIncomesAmount: number;
  expenseCategories: ExpenseCategoryStatistics[];
  expensesStatistics: ExpensesStatistics;
  filterRange: StatisticsRangeFilter;
  expenses: ExpenseBase[];
}

/** Fired when a chart bar/point is pressed, with the period's raw value, its label, and its index in the range. */
export type BarClickHandler = (
  value: number,
  label: string,
  index: number,
) => void;
