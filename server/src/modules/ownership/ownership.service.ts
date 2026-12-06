import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, IsNull, Repository } from 'typeorm';
import { Wallet } from '../wallets/entities/wallet.entity';
import { Budget } from '../budgets/entities/budget.entity';
import { ExpenseCategory } from '../expense-categories/entities/expense-category.entity';

/**
 * Checks that an id from a request body points at a row the user may link
 * to. Someone else's row answers 404 with a generic message that never
 * echoes the id, so the id can't be used to probe for other users' data.
 * A blank id is rejected before querying: a where with `id: undefined`
 * drops the condition and would match any row.
 *
 * OwnershipModule only registers repositories and imports no other domain
 * module, so any module can use it without creating a circular dependency
 * (WalletsModule and BudgetsModule both depend on ExpensesModule).
 */
@Injectable()
export class OwnershipService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(Budget)
    private readonly budgetRepo: Repository<Budget>,
    @InjectRepository(ExpenseCategory)
    private readonly categoryRepo: Repository<ExpenseCategory>,
  ) {}

  async assertWalletOwned(
    walletId: string | null | undefined,
    userId: string,
  ): Promise<void> {
    await this.assertRowOwned(this.walletRepo, walletId, userId, 'Wallet');
  }

  async assertBudgetOwned(
    budgetId: string | null | undefined,
    userId: string,
  ): Promise<void> {
    await this.assertRowOwned(this.budgetRepo, budgetId, userId, 'Budget');
  }

  /**
   * The category must be a system one (no owner) or belong to `userId`.
   * Its own walletId is deliberately not checked: an owner's categories
   * (and system ones) can be used in any of that owner's wallets, not only
   * the one they were created in. The Premium lock is not checked here:
   * see ExpenseCategoriesService.assertCategoryUsable.
   */
  async assertCategoryOwned(
    categoryId: string | null | undefined,
    userId: string,
  ): Promise<ExpenseCategory> {
    const category = categoryId
      ? await this.categoryRepo.findOne({
          where: [
            { id: categoryId, ownerId: userId },
            { id: categoryId, ownerId: IsNull() },
          ],
        })
      : null;
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  private async assertRowOwned<T extends { id: string; ownerId: string }>(
    repo: Repository<T>,
    id: string | null | undefined,
    ownerId: string,
    label: string,
  ): Promise<void> {
    const exists =
      !!id &&
      (await repo.exists({
        // TypeORM can't narrow a generic entity's where; T guarantees both
        // columns exist.
        where: { id, ownerId } as FindOptionsWhere<T>,
      }));
    if (!exists) throw new NotFoundException(`${label} not found`);
  }
}
