import { ExpenseCategoryBase } from 'src/modules/expense-categories/dto/expense-category.dto';
import { RecurrenceFrequency } from '../entities/recurring-transaction.entity';

export class RecurringTransactionBase {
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
  createdAt: Date;
}
