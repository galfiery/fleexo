import { Injectable } from '@nestjs/common';
import { OwnershipService } from '../ownership/ownership.service';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service';

/** Ids a request body links to another row. */
export interface LinkedIds {
  categoryId?: string | null;
  walletId?: string | null;
  budgetId?: string | null;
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
 *
 * Its own module, separate from OwnershipModule, because the `usable`
 * check needs ExpenseCategoriesService, which itself uses OwnershipService.
 */
@Injectable()
export class LinkedIdsService {
  constructor(
    private readonly ownershipService: OwnershipService,
    private readonly expenseCategoriesService: ExpenseCategoriesService,
  ) {}

  async assertOwned(
    ids: LinkedIds,
    userId: string,
    { category, current }: LinkedIdsOptions,
  ): Promise<void> {
    const isCreate = current === undefined;
    const needsCheck = (next?: string | null, prev?: string | null) =>
      !!next && (isCreate || next !== prev);

    if (isCreate || needsCheck(ids.categoryId, current.categoryId)) {
      if (category === 'usable') {
        await this.expenseCategoriesService.assertCategoryUsable(
          ids.categoryId,
          userId,
        );
      } else {
        await this.ownershipService.assertCategoryOwned(ids.categoryId, userId);
      }
    }
    if (needsCheck(ids.walletId, current?.walletId)) {
      await this.ownershipService.assertWalletOwned(ids.walletId, userId);
    }
    if (needsCheck(ids.budgetId, current?.budgetId)) {
      await this.ownershipService.assertBudgetOwned(ids.budgetId, userId);
    }
  }
}
