import { UserMapper } from 'src/modules/users/mappers/user.mapper';
import { ExpenseBase, ExpenseDetail } from '../dto/expense.dto';
import { Expense } from '../entities/expense.entity';

// Returns undefined — not a guess — when the recurringTransaction relation
// wasn't loaded by the query that fetched this expense, since we genuinely
// can't tell active from paused without it. Exported so any other mapper
// producing a recurring-eligible expense view (e.g.
// GroupsService.mapExpenseToGroupDetail) can reuse the exact same
// resolution rules instead of re-deriving them.
export function resolveRecurringStatus(
  expense: Expense,
): 'active' | 'paused' | undefined {
  if (!expense.recurringTransactionId) return undefined;
  if (!expense.recurringTransaction) return undefined;
  return expense.recurringTransaction.isActive ? 'active' : 'paused';
}

// recurringTransactionId/recurringFrequency follow the same "relation
// loaded" guard as resolveRecurringStatus above — reported for a *paused*
// series too, not just an active one. The edit form shows these read-only
// (frequency as a disabled chip, alongside the active/paused status) for
// both states; hiding them for a stopped series would make it look like
// the expense was never part of one at all.
function isRecurringRelationLoaded(expense: Expense): boolean {
  return !!expense.recurringTransactionId && !!expense.recurringTransaction;
}

export class ExpenseMapper {
  static toExpenseDetail(expense: Expense): ExpenseDetail {
    const recurringLoaded = isRecurringRelationLoaded(expense);

    return {
      id: expense.id,
      description: expense.description,
      amount: Number(expense.amount),
      date: expense.date,
      category: expense.category,
      currencyId: expense.currencyId,
      groupId: expense.groupId ?? undefined,
      walletId: expense.walletId ?? undefined,
      budgetId: expense.budgetId ?? undefined,
      createdAt: expense.createdAt,
      isRecurrent: expense.isRecurrent,
      recurringTransactionId: recurringLoaded
        ? (expense.recurringTransactionId ?? undefined)
        : undefined,
      recurringFrequency: recurringLoaded
        ? expense.recurringTransaction?.frequency
        : undefined,
      recurringStatus: resolveRecurringStatus(expense),
      isIncome: expense.isIncome,
      owner: UserMapper.toUserBase(expense.owner),
    };
  }
  static toExpenseBase(expense: Expense): ExpenseBase {
    const recurringLoaded = isRecurringRelationLoaded(expense);

    return {
      id: expense.id,
      description: expense.description,
      amount: Number(expense.amount),
      groupId: expense.groupId,
      isIncome: expense.isIncome,
      walletId: expense.walletId ?? undefined,
      budgetId: expense.budgetId ?? undefined,
      walletTitle: expense.wallet?.title,
      date: expense.date,
      category: expense.category,
      currency: expense.currency ?? undefined,
      isRecurrent: expense.isRecurrent,
      recurringTransactionId: recurringLoaded
        ? (expense.recurringTransactionId ?? undefined)
        : undefined,
      recurringFrequency: recurringLoaded
        ? expense.recurringTransaction?.frequency
        : undefined,
      recurringStatus: resolveRecurringStatus(expense),
    };
  }
}
