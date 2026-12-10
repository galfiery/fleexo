import { ExpenseCategoryBase } from 'src/modules/expense-categories/dto/expense-category.dto';

export class BudgetBase {
  id: string;
  title: string;
  amount: number;
  frequency: 'weekly' | 'monthly';
  startDate: Date;
  endDate: Date;
  type: 'standard' | 'long';
  category: ExpenseCategoryBase;
  spent: number;
  walletId: string;
  dayOfWeek?: number;
  dayOfMonth?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
