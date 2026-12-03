import { ExpenseCategoryBase } from "@/features/expenses/dto/expense-category.dto";

export interface BudgetBase {
  id: string;
  title: string;
  amount: number;
  frequency: "weekly" | "monthly";
  startDate: Date;
  endDate: Date;
  type: "standard" | "long";
  category: ExpenseCategoryBase;
  spent: number;
  walletId: string;
  dayOfWeek?: number;
  dayOfMonth?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBudgetDto {
  title: string;
  amount: number;
  frequency: "weekly" | "monthly";
  startDate: Date;
  endDate: Date;
  type: "standard" | "long";
  walletId: string;
  categoryId: string;
  dayOfWeek?: number;
  dayOfMonth?: number;
}

export interface UpdateBudgetDto {
  title?: string;
  amount?: number;
  frequency?: "weekly" | "monthly";
  startDate?: Date;
  endDate?: Date;
  type?: "standard" | "long";
  walletId?: string;
  categoryId?: string;
  dayOfWeek?: number;
  dayOfMonth?: number;
}
