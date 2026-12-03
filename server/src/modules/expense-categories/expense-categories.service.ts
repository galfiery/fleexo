import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { ExpenseCategory } from './entities/expense-category.entity';
import { ExpenseCategoryBase, SyncExpenseCategoryItemDto } from './dto/expense-category.dto';
import { CreateExpenseCategoryRequestDto } from './dto/create-expense-category.dto';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../users/entities/users.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { ExpensesService } from '../expenses/expenses.service';
import { Budget } from '../budgets/entities/budget.entity';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { SubscriptionPlan } from '../subscriptions/dto/subscription.dto';

type CategoryKind = 'income' | 'expense';

// How many of a Standard (non-Premium) user's own categories of each kind
// stay usable. Income categories are entirely Premium (0 free); one
// expense category is free, a second one requires Premium. System/default
// categories (ownerId null) are outside this entirely — never gated.
const FREE_CATEGORY_QUOTA: Record<CategoryKind, number> = {
    income: 0,
    expense: 1,
};

@Injectable()
export class ExpenseCategoriesService {
    constructor(
        @InjectRepository(ExpenseCategory)
        private readonly categoryRepo: Repository<ExpenseCategory>,
        @InjectRepository(Expense)
        private readonly expenseRepo: Repository<Expense>,
        @InjectRepository(Budget)
        private readonly budgetRepo: Repository<Budget>,
        private readonly subscriptionsService: SubscriptionsService,
    ) {}

    private kindOf(isIncome?: boolean | null): CategoryKind {
        return isIncome ? 'income' : 'expense';
    }

    // Which of an owner's own categories are currently locked: everything
    // beyond their free quota for that kind, ranked oldest-first — so a
    // downgrade always locks the *newest* categories of each kind first and
    // never "swaps out" a category that used to be free. Premium owners
    // have nothing locked. Only called for a non-null ownerId (system/
    // default categories never reach here).
    private async getLockedCategoryIds(ownerId: string): Promise<Set<string>> {
        const plan = await this.subscriptionsService.getCurrentPlan(ownerId);
        if (plan === SubscriptionPlan.PREMIUM) return new Set();

        const owned = await this.categoryRepo.find({
            where: { ownerId },
            order: { createdAt: 'ASC' },
        });

        const locked = new Set<string>();
        for (const kind of ['income', 'expense'] as const) {
            const ofKind = owned.filter((c) => this.kindOf(c.isIncome) === kind);
            for (const category of ofKind.slice(FREE_CATEGORY_QUOTA[kind])) {
                locked.add(category.id);
            }
        }
        return locked;
    }

    private async isCategoryLocked(category: {
        id: string;
        ownerId?: string | null;
    }): Promise<boolean> {
        if (!category.ownerId) return false;

        const lockedIds = await this.getLockedCategoryIds(category.ownerId);
        return lockedIds.has(category.id);
    }

    // Guards every place a category gets attached to a transaction (new
    // expense/income, or an existing one being re-pointed at a different
    // category) — a locked category can't be used going forward, even
    // though the transactions it already backs are left untouched.
    async assertCategoryUsable(categoryId: string): Promise<void> {
        const category = await this.categoryRepo.findOne({ where: { id: categoryId } });
        if (!category) return; // not this method's job — the caller's own FK/lookup handles a missing category

        if (await this.isCategoryLocked(category)) {
            const kind = this.kindOf(category.isIncome);
            throw new ForbiddenException(
                `"${category.description}" is a Premium ${kind} category and your subscription has expired. Upgrade to Fleexo Premium to use it again.`,
            );
        }
    }

    // Guards creating a category outright: a Standard user can have at
    // most FREE_CATEGORY_QUOTA[kind] of their own categories of that kind
    // in total (locked ones still count — deleting a locked one is itself
    // blocked, so this can't be worked around by churning categories).
    private async assertCanCreateCategory(userId: string, isIncome: boolean): Promise<void> {
        const plan = await this.subscriptionsService.getCurrentPlan(userId);
        if (plan === SubscriptionPlan.PREMIUM) return;

        const kind = this.kindOf(isIncome);
        const quota = FREE_CATEGORY_QUOTA[kind];

        const owned = await this.categoryRepo.find({ where: { ownerId: userId } });
        const existingCount = owned.filter((c) => this.kindOf(c.isIncome) === kind).length;

        if (existingCount >= quota) {
            throw new ForbiddenException(
                quota === 0
                    ? `Creating ${kind} categories requires Fleexo Premium.`
                    : `Creating more than ${quota} ${kind} categor${quota === 1 ? 'y' : 'ies'} requires Fleexo Premium.`,
            );
        }
    }

    // Categories that back at least one of the owner's budgets can't be
    // deleted (deleting one would orphan the budget's category_id FK, which
    // MySQL would reject anyway, but surfacing it here lets the UI disable
    // the delete action instead of the user hitting a raw DB error).
    async getCategoryIdsWithBudgets(ownerId: string): Promise<string[]> {
        const rows = await this.budgetRepo
            .createQueryBuilder('budget')
            .select('DISTINCT budget.category_id', 'categoryId')
            .where('budget.owner_id = :ownerId', { ownerId })
            .getRawMany<{ categoryId: string }>();

        return rows.map((r) => r.categoryId);
    }

    async getAllCategories(owner: User, income?: string): Promise<ExpenseCategoryBase[]> {
        if (!owner) return [];
        const categories = await this.categoryRepo.find(
            { where: [{ ownerId: owner.id }, { ownerId: IsNull() }], order: { code: 'ASC' } },
        );

        const lockedIds = await this.getLockedCategoryIds(owner.id);

        const allCategories = categories.map(c => ({
            id: c.id,
            code: c.code,
            isIncome: c.isIncome,
            icon: c.icon,
            color: c.color,
            walletId: c.walletId,
            ownerId: c.ownerId,
            description: c.description,
            locked: lockedIds.has(c.id),
        }));

        if (!income || income === 'false') return allCategories.filter(c => !c.isIncome);

        return allCategories.filter(c => !!c.isIncome);
    }

    async getCategoriesAvailableForBudget(
        ownerId: string,
        walletId?: string,
    ): Promise<ExpenseCategory[]> {
        const query = this.categoryRepo
            .createQueryBuilder('category')
            .where('(category.owner_id = :ownerId OR category.owner_id IS NULL)', { ownerId })
            .andWhere('category.is_income IS NOT TRUE')
            .andWhere(`category.id NOT IN (
                SELECT DISTINCT b.category_id
                FROM budgets b
                WHERE b.category_id IS NOT NULL
                AND b.owner_id = :ownerId
            )`);

        if (walletId) {
            query.andWhere(
                '(category.wallet_id = :walletId OR category.wallet_id IS NULL)',
                { walletId },
            );
        }

        return query.orderBy('category.code', 'ASC').getMany();
    }

    async syncCategories(
        owner: User,
        incoming: SyncExpenseCategoryItemDto[],
    ): Promise<void> {
        const existing = await this.categoryRepo.find({
            where: { ownerId: owner.id },
        });

        const existingIds = new Set(existing.map((e) => e.id));

        // Reject the whole batch up front if it tries to delete a category
        // a budget still points to — the app's own UI already disables that
        // action, so this only fires for stale state or a direct API call.
        const deletedIds = incoming
            .filter((item) => item.deleted && existingIds.has(item.id))
            .map((item) => item.id);

        if (deletedIds.length > 0) {
            const categoryIdsWithBudgets = await this.getCategoryIdsWithBudgets(owner.id);
            const blockedIds = deletedIds.filter((id) => categoryIdsWithBudgets.includes(id));

            if (blockedIds.length > 0) {
                const blockedNames = existing
                    .filter((c) => blockedIds.includes(c.id))
                    .map((c) => c.description)
                    .join(', ');
                throw new ConflictException(
                    `Cannot delete categories still used by a budget: ${blockedNames}`,
                );
            }
        }

        // Category quotas (0 income / 1 expense free) are Premium: block
        // creating beyond the free quota for either kind, and block editing
        // or deleting an already-locked category — whenever the owner
        // isn't currently Premium. Checked as one pass up front, per kind —
        // like the budget-conflict check above — so a blocked batch changes
        // nothing rather than partially applying.
        const plan = await this.subscriptionsService.getCurrentPlan(owner.id);
        if (plan !== SubscriptionPlan.PREMIUM) {
            const existingById = new Map(existing.map((e) => [e.id, e]));
            const blockedNames: string[] = [];

            const isNewItem = (item: SyncExpenseCategoryItemDto) => {
                const isTemporaryId = item.id?.startsWith('new_');
                return !existingIds.has(item.id) || isTemporaryId;
            };

            for (const kind of ['income', 'expense'] as const) {
                const quota = FREE_CATEGORY_QUOTA[kind];
                const existingOfKind = existing
                    .filter((c) => this.kindOf(c.isIncome) === kind)
                    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
                const lockedIds = new Set(existingOfKind.slice(quota).map((c) => c.id));

                const itemsOfKind = incoming.filter((item) => {
                    const current = isNewItem(item) ? undefined : existingById.get(item.id);
                    return this.kindOf(current ? current.isIncome : item.isIncome) === kind;
                });

                const deletingExistingCount = itemsOfKind.filter(
                    (item) => !isNewItem(item) && item.deleted,
                ).length;

                // How many brand-new categories of this kind this batch may
                // still add, accounting for any of the owner's existing
                // ones of this kind being deleted in the same batch (e.g.
                // replacing your one free expense category with another).
                let availableNewSlots = Math.max(
                    0,
                    quota - (existingOfKind.length - deletingExistingCount),
                );

                for (const item of itemsOfKind) {
                    if (isNewItem(item)) {
                        if (item.deleted) continue;
                        if (availableNewSlots > 0) {
                            availableNewSlots--;
                        } else {
                            blockedNames.push(item.description || 'new category');
                        }
                        continue;
                    }

                    if (!lockedIds.has(item.id)) continue;
                    const current = existingById.get(item.id)!;

                    const isEdited =
                        !item.deleted &&
                        (current.description !== item.description ||
                            current.icon !== item.icon ||
                            current.color !== item.color);

                    if (item.deleted || isEdited) {
                        blockedNames.push(current.description);
                    }
                }
            }

            if (blockedNames.length > 0) {
                throw new ForbiddenException(
                    `These categories require Fleexo Premium: ${blockedNames.join(', ')}`,
                );
            }
        }

        const noneCategory = await this.categoryRepo.findOne({
            where: { code: 'NONE' },
        });

        for (const item of incoming) {
            const isTemporaryId = item.id?.startsWith('new_');
            const isExisting = existingIds.has(item.id) && !isTemporaryId;

            if (item.deleted) {
                if (isExisting) {
                    if (noneCategory) {
                        await this.expenseRepo.update(
                            { categoryId: item.id },
                            { categoryId: noneCategory.id },
                        );
                    }
                    await this.categoryRepo.delete({ id: item.id, ownerId: owner.id });
                }
                continue;
            }

            if (isExisting) {
                await this.categoryRepo.update(
                    { id: item.id, ownerId: owner.id },
                    {
                        description: item.description,
                        icon: item.icon,
                        color: item.color,
                        updatedAt: new Date(),
                    },
                );
            } else {
                await this.categoryRepo.save(
                    this.categoryRepo.create({
                        id: uuidv4(),
                        code: item.description,
                        description: item.description,
                        icon: item.icon,
                        color: item.color,
                        isIncome: item.isIncome ?? false,
                        ownerId: owner.id,
                        walletId: item.walletId,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    }),
                );
            }
        }
    }

    async createCategory(
        userId: string,
        dto: CreateExpenseCategoryRequestDto,
    ): Promise<ExpenseCategoryBase> {
        await this.assertCanCreateCategory(userId, !!dto.isIncome);

        const category = this.categoryRepo.create({
            id: uuidv4(),
            code: dto.code,
            description: dto.description,
            isIncome: dto.isIncome,
            ownerId: userId,
            walletId: dto.walletId,
            icon: dto.icon,
            color: dto.color,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        const saved = await this.categoryRepo.save(category);
        return saved;
    }

    async getCategoriesByWallet(
        userId: string,
        walletId: string,
        income?: string,
    ): Promise<ExpenseCategoryBase[]> {
        const categories = await this.categoryRepo.find({
            where: [
                { ownerId: IsNull(), walletId: IsNull() },
                { ownerId: userId },
            ],
            order: { code: 'ASC' },
        });

        const isIncome = income === 'true';
        const filtered = isIncome ? categories.filter(c => !!c.isIncome) : categories.filter(c => !c.isIncome);

        const lockedIds = await this.getLockedCategoryIds(userId);

        return filtered.map((c) => ({
            id: c.id,
            code: c.code,
            description: c.description,
            isIncome: c.isIncome,
            ownerId: c.ownerId,
            walletId: c.walletId,
            icon: c.icon,
            color: c.color,
            locked: lockedIds.has(c.id),
        }));
    }
}
