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

export class CreateRecurringTransactionRequestDto {
  description?: string;
  categoryId: string;
  amount: number;
  isIncome?: boolean;
  currencyId: string;
  walletId?: string;
  groupId?: string;
  budgetId?: string;
  // First occurrence date ('YYYY-MM-DD'); also the monthly day-of-month anchor.
  date: string;
  frequency: RecurrenceFrequency;
}

/**
 * Deliberately minimal: no `ownerId`, `id`, `isActive`, `groupId`, or
 * `isIncome`. Ownership is derived from the authenticated user (see
 * RecurringTransactionsService.update), never the request body. `isActive`
 * only ever changes through the dedicated pause/resume endpoints, so it
 * can't be toggled as a side effect of an unrelated field edit. `date`
 * (when provided) re-anchors both `startDate` and `nextOccurrenceDate` to
 * the same value — see RecurringTransactionsService.update — which only
 * affects occurrences generated from this point on; already-generated
 * expenses are separate rows and are never touched by this.
 */
export class UpdateRecurringTransactionRequestDto {
  description?: string;
  categoryId?: string;
  amount?: number;
  currencyId?: string;
  walletId?: string;
  budgetId?: string;
  frequency?: RecurrenceFrequency;
  date?: string;
}
