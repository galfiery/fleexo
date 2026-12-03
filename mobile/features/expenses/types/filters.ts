export type DateFilter = "all" | "today" | "week" | "month" | "year";

export type ExpenseTypeFilter = "all" | "expense" | "income";

export interface Filter<T> {
  id: string;
  label: string;
  value: T;
}
