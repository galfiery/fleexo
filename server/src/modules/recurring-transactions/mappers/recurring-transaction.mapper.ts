import { RecurringTransactionBase } from '../dto/recurring-transaction.dto';
import { RecurringTransaction } from '../entities/recurring-transaction.entity';

const toDateStr = (value: Date | string): string =>
  new Date(value).toISOString().slice(0, 10);

export function toRecurringTransactionBase(
  entity: RecurringTransaction,
): RecurringTransactionBase {
  return {
    id: entity.id,
    categoryId: entity.categoryId,
    category: entity.category
      ? {
          id: entity.category.id,
          code: entity.category.code,
          description: entity.category.description,
          isIncome: entity.category.isIncome,
          icon: entity.category.icon,
          color: entity.category.color,
        }
      : undefined,
    description: entity.description,
    amount: Number(entity.amount),
    isIncome: !!entity.isIncome,
    currencyId: entity.currencyId,
    walletId: entity.walletId ?? undefined,
    groupId: entity.groupId ?? undefined,
    budgetId: entity.budgetId ?? undefined,
    frequency: entity.frequency,
    startDate: toDateStr(entity.startDate),
    nextOccurrenceDate: toDateStr(entity.nextOccurrenceDate),
    isActive: !!entity.isActive,
    createdAt: entity.createdAt,
  };
}
