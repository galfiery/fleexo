import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Budget } from './entities/budget.entity';

/**
 * Guards every place a budget id from a request body gets attached to
 * another row (expense, recurring transaction). Someone else's budget is
 * reported as not found, so the id can't be used to probe for other
 * users' budgets. The message never echoes the id, like the wallet and
 * category checks. A blank id is rejected before querying: a where with
 * `id: undefined` drops the condition and would match any budget.
 *
 * A plain function over the Budget repository, not a BudgetsService
 * method: RecurringTransactionsModule must not depend on BudgetsModule
 * (which depends on ExpensesModule, which depends on it), so it registers
 * Budget with TypeOrmModule.forFeature and calls this instead.
 */
export async function assertOwnedBudget(
  budgetRepo: Repository<Budget>,
  budgetId: string | null | undefined,
  ownerId: string,
): Promise<void> {
  const exists =
    !!budgetId &&
    (await budgetRepo.exists({ where: { id: budgetId, ownerId } }));
  if (!exists) throw new NotFoundException('Budget not found');
}
