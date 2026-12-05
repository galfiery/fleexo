import { Repository } from 'typeorm';
import { ExpenseCategoriesService } from '../modules/expense-categories/expense-categories.service';
import { Wallet } from '../modules/wallets/entities/wallet.entity';
import { assertOwnedWallet } from '../modules/wallets/wallet-ownership';
import { Budget } from '../modules/budgets/entities/budget.entity';
import { assertOwnedBudget } from '../modules/budgets/budget-ownership';

/** Ids a request body links to another row. */
export interface LinkedIds {
  categoryId?: string | null;
  walletId?: string | null;
  budgetId?: string | null;
}

/**
 * What the checks run against. The repositories are only needed for the
 * ids the caller can actually send (a group expense has no wallet or
 * budget, a budget has no budget).
 */
export interface LinkedIdsCheckers {
  categories: ExpenseCategoriesService;
  walletRepo?: Repository<Wallet>;
  budgetRepo?: Repository<Budget>;
}

export interface LinkedIdsOptions {
  /**
   * `usable` for anything that becomes a transaction (expense, group
   * expense, recurring template): owned and not locked by the Premium
   * category quota. `owned` for a budget, which is never a transaction.
   */
  category: 'usable' | 'owned';
  /**
   * The ids the row links to today; leave out on create. On create the
   * category is required and always checked. On update only an id that
   * is present and different from the current one is checked, so editing
   * other fields of a row that already points at a (now locked, or in a
   * group, another member's) category keeps working.
   */
  current?: LinkedIds;
}

/**
 * Guards every place a request body links a row to a category, wallet or
 * budget: each id must belong to `userId` (a category may also be a system
 * one), otherwise it answers 404. Wallet and budget are optional: blank or
 * `null` (detaching) is never checked. The checks run in a fixed order
 * (category, wallet, budget) and before the caller writes anything.
 */
export async function assertLinkedIdsOwned(
  checkers: LinkedIdsCheckers,
  ids: LinkedIds,
  userId: string,
  { category, current }: LinkedIdsOptions,
): Promise<void> {
  const isCreate = current === undefined;
  const needsCheck = (next?: string | null, prev?: string | null) =>
    !!next && (isCreate || next !== prev);

  if (isCreate || needsCheck(ids.categoryId, current.categoryId)) {
    if (category === 'usable') {
      await checkers.categories.assertCategoryUsable(ids.categoryId, userId);
    } else {
      await checkers.categories.assertCategoryOwned(ids.categoryId, userId);
    }
  }
  if (needsCheck(ids.walletId, current?.walletId)) {
    await assertOwnedWallet(
      required(checkers.walletRepo, 'walletRepo'),
      ids.walletId,
      userId,
    );
  }
  if (needsCheck(ids.budgetId, current?.budgetId)) {
    await assertOwnedBudget(
      required(checkers.budgetRepo, 'budgetRepo'),
      ids.budgetId,
      userId,
    );
  }
}

// A caller that can receive a wallet or budget id but didn't pass the
// repository to check it is a programming error: fail loudly rather than
// skip the check.
function required<T>(repo: T | undefined, name: string): T {
  if (!repo) {
    throw new Error(`assertLinkedIdsOwned: ${name} is required for this id`);
  }
  return repo;
}
