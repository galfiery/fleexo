import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ExpenseCategoriesService } from './expense-categories.service';
import { OwnershipService } from '../ownership/ownership.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { Budget } from '../budgets/entities/budget.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { createService } from '../../testing/create-service';
import { ExpenseCategory } from './entities/expense-category.entity';

describe('ExpenseCategoriesService', () => {
  function buildService() {
    const categoryRepo: any = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn(),
      create: jest.fn((x: any) => x),
      save: jest.fn(async (x: any) => x),
      update: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    const expenseRepo: any = {
      update: jest.fn().mockResolvedValue(undefined),
    };
    const budgetRepo: any = {
      createQueryBuilder: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      }),
    };
    const subscriptionsService: any = {
      getCurrentPlan: jest.fn().mockResolvedValue('PREMIUM'),
    };
    // Every wallet id is the user's own unless a test says otherwise.
    const walletRepo: any = {
      exists: jest.fn().mockResolvedValue(true),
    };

    const service = createService(ExpenseCategoriesService, [
      [ExpenseCategory, categoryRepo],
      [Expense, expenseRepo],
      [Budget, budgetRepo],
      [SubscriptionsService, subscriptionsService],
      [
        OwnershipService,
        createService(OwnershipService, [
          [Wallet, walletRepo],
          [ExpenseCategory, categoryRepo],
        ]),
      ],
    ]);

    return {
      service,
      categoryRepo,
      expenseRepo,
      budgetRepo,
      subscriptionsService,
      walletRepo,
    };
  }

  const cat = (overrides: Partial<any>) => ({
    id: 'cat-1',
    ownerId: 'user-1',
    isIncome: false,
    description: 'Category',
    icon: '🛒',
    color: '#fff',
    createdAt: new Date('2026-01-01'),
    ...overrides,
  });

  describe('assertCategoryUsable', () => {
    it('rejects a user-owned income category (0 free) once its owner is no longer Premium', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      const income = cat({
        id: 'cat-income',
        isIncome: true,
        description: 'Freelance',
      });
      categoryRepo.findOne.mockResolvedValue(income);
      categoryRepo.find.mockResolvedValue([income]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await expect(
        service.assertCategoryUsable('cat-income', 'user-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it("allows a user's only (first) expense category — the free one — even when not Premium", async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      const expense = cat({ id: 'cat-1', createdAt: new Date('2026-01-01') });
      categoryRepo.findOne.mockResolvedValue(expense);
      categoryRepo.find.mockResolvedValue([expense]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await expect(
        service.assertCategoryUsable('cat-1', 'user-1'),
      ).resolves.toBeUndefined();
    });

    it("locks a user's second (and later) expense category once not Premium, keeping the oldest one free", async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      const first = cat({ id: 'cat-1', createdAt: new Date('2026-01-01') });
      const second = cat({
        id: 'cat-2',
        description: 'Second',
        createdAt: new Date('2026-02-01'),
      });
      categoryRepo.find.mockResolvedValue([first, second]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      categoryRepo.findOne.mockResolvedValue(first);
      await expect(
        service.assertCategoryUsable('cat-1', 'user-1'),
      ).resolves.toBeUndefined();

      categoryRepo.findOne.mockResolvedValue(second);
      await expect(
        service.assertCategoryUsable('cat-2', 'user-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows any number of expense categories while the owner is Premium', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      const second = cat({ id: 'cat-2', createdAt: new Date('2026-02-01') });
      categoryRepo.findOne.mockResolvedValue(second);
      categoryRepo.find.mockResolvedValue([cat({ id: 'cat-1' }), second]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('PREMIUM');

      await expect(
        service.assertCategoryUsable('cat-2', 'user-1'),
      ).resolves.toBeUndefined();
    });

    it('never locks a system default category (no owner)', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      categoryRepo.findOne.mockResolvedValue(
        cat({ id: 'cat-3', ownerId: null, isIncome: true }),
      );
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await expect(
        service.assertCategoryUsable('cat-3', 'user-1'),
      ).resolves.toBeUndefined();
      expect(subscriptionsService.getCurrentPlan).not.toHaveBeenCalled();
    });

    it('only looks up a category owned by the user or a system one', async () => {
      const { service, categoryRepo } = buildService();
      categoryRepo.findOne.mockResolvedValue(cat({ id: 'cat-1' }));

      await service.assertCategoryUsable('cat-1', 'user-1');

      expect(categoryRepo.findOne).toHaveBeenCalledWith({
        where: [
          { id: 'cat-1', ownerId: 'user-1' },
          {
            id: 'cat-1',
            ownerId: expect.objectContaining({ _type: 'isNull' }),
          },
        ],
      });
    });

    it("rejects another user's category as not found", async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      // Scoped query: another user's category doesn't come back.
      categoryRepo.findOne.mockResolvedValue(null);

      await expect(
        service.assertCategoryUsable('someone-elses-cat', 'user-1'),
      ).rejects.toThrow(NotFoundException);
      expect(subscriptionsService.getCurrentPlan).not.toHaveBeenCalled();
    });

    it.each([undefined, null, ''])(
      'rejects a blank category id (%p) without querying',
      async (blank) => {
        const { service, categoryRepo } = buildService();

        await expect(
          service.assertCategoryUsable(blank as any, 'user-1'),
        ).rejects.toThrow(NotFoundException);
        expect(categoryRepo.findOne).not.toHaveBeenCalled();
      },
    );
  });

  describe('createCategory', () => {
    it('rejects creating an income category (0 free) when the user is not Premium', async () => {
      const { service, subscriptionsService, categoryRepo } = buildService();
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await expect(
        service.createCategory('user-1', {
          code: 'FREELANCE',
          description: 'Freelance',
          isIncome: true,
          ownerId: 'user-1',
          walletId: 'wallet-1',
          icon: '💼',
          color: '#fff',
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(categoryRepo.save).not.toHaveBeenCalled();
    });

    it('allows creating a first expense category when the user is not Premium', async () => {
      const { service, subscriptionsService, categoryRepo } = buildService();
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');
      categoryRepo.find.mockResolvedValue([]);

      await service.createCategory('user-1', {
        code: 'GROCERIES',
        description: 'Groceries',
        isIncome: false,
        ownerId: 'user-1',
        walletId: 'wallet-1',
        icon: '🛒',
        color: '#fff',
      });

      expect(categoryRepo.save).toHaveBeenCalled();
    });

    it('rejects creating a second expense category when the user is not Premium', async () => {
      const { service, subscriptionsService, categoryRepo } = buildService();
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');
      categoryRepo.find.mockResolvedValue([cat({ id: 'cat-1' })]);

      await expect(
        service.createCategory('user-1', {
          code: 'FUN',
          description: 'Fun',
          isIncome: false,
          ownerId: 'user-1',
          walletId: 'wallet-1',
          icon: '🎉',
          color: '#fff',
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(categoryRepo.save).not.toHaveBeenCalled();
    });

    it('allows creating any number of expense categories when the user is Premium', async () => {
      const { service, subscriptionsService, categoryRepo } = buildService();
      subscriptionsService.getCurrentPlan.mockResolvedValue('PREMIUM');
      categoryRepo.find.mockResolvedValue([
        cat({ id: 'cat-1' }),
        cat({ id: 'cat-2' }),
      ]);

      await service.createCategory('user-1', {
        code: 'FUN',
        description: 'Fun',
        isIncome: false,
        ownerId: 'user-1',
        walletId: 'wallet-1',
        icon: '🎉',
        color: '#fff',
      });

      expect(categoryRepo.save).toHaveBeenCalled();
    });
    it("rejects a walletId that isn't the user's own, without saving", async () => {
      const { service, categoryRepo, walletRepo } = buildService();
      walletRepo.exists.mockResolvedValue(false);

      await expect(
        service.createCategory('user-1', {
          code: 'FUN',
          description: 'Fun',
          isIncome: false,
          ownerId: 'user-1',
          walletId: 'someone-elses-wallet',
          icon: '🎉',
          color: '#fff',
        }),
      ).rejects.toThrow(NotFoundException);
      expect(walletRepo.exists).toHaveBeenCalledWith({
        where: { id: 'someone-elses-wallet', ownerId: 'user-1' },
      });
      expect(categoryRepo.save).not.toHaveBeenCalled();
    });

    it('does not check the wallet when no walletId is given', async () => {
      const { service, categoryRepo, walletRepo } = buildService();

      await service.createCategory('user-1', {
        code: 'FUN',
        description: 'Fun',
        isIncome: false,
        ownerId: 'user-1',
        icon: '🎉',
        color: '#fff',
      } as any);

      expect(walletRepo.exists).not.toHaveBeenCalled();
      expect(categoryRepo.save).toHaveBeenCalled();
    });
  });

  describe('syncCategories', () => {
    const owner: any = { id: 'user-1' };

    it("rejects the whole batch when a new category uses a wallet that isn't the owner's", async () => {
      const { service, categoryRepo, expenseRepo, walletRepo } = buildService();
      categoryRepo.find.mockResolvedValue([cat({ id: 'cat-1' })]);
      walletRepo.exists.mockResolvedValue(false);

      await expect(
        service.syncCategories(owner, [
          { ...cat({ id: 'cat-1' }), deleted: true } as any,
          {
            id: 'new_1',
            description: 'Fun',
            icon: '🎉',
            color: '#fff',
            isIncome: false,
            walletId: 'someone-elses-wallet',
          } as any,
        ]),
      ).rejects.toThrow(NotFoundException);
      expect(walletRepo.exists).toHaveBeenCalledWith({
        where: { id: 'someone-elses-wallet', ownerId: 'user-1' },
      });
      expect(categoryRepo.save).not.toHaveBeenCalled();
      expect(categoryRepo.delete).not.toHaveBeenCalled();
      expect(expenseRepo.update).not.toHaveBeenCalled();
    });

    it("only checks new categories' wallets, not existing or deleted ones", async () => {
      const { service, categoryRepo, walletRepo } = buildService();
      categoryRepo.find.mockResolvedValue([
        cat({ id: 'cat-1', walletId: 'wallet-old' }),
      ]);

      await service.syncCategories(owner, [
        { ...cat({ id: 'cat-1' }), walletId: 'wallet-old' } as any,
        {
          id: 'new_1',
          description: 'Gone',
          icon: '🎉',
          color: '#fff',
          isIncome: false,
          walletId: 'wallet-deleted',
          deleted: true,
        } as any,
        {
          id: 'new_2',
          description: 'Fun',
          icon: '🎉',
          color: '#fff',
          isIncome: false,
          walletId: 'wallet-1',
        } as any,
      ]);

      expect(walletRepo.exists).toHaveBeenCalledTimes(1);
      expect(walletRepo.exists).toHaveBeenCalledWith({
        where: { id: 'wallet-1', ownerId: 'user-1' },
      });
      expect(categoryRepo.save).toHaveBeenCalledTimes(1);
    });

    it('rejects adding a new income category when the user is not Premium', async () => {
      const { service, subscriptionsService } = buildService();
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await expect(
        service.syncCategories(owner, [
          {
            id: 'new_1',
            description: 'Freelance',
            icon: '💼',
            color: '#fff',
            isIncome: true,
          } as any,
        ]),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows adding a first new expense category when the user is not Premium', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await service.syncCategories(owner, [
        {
          id: 'new_1',
          description: 'Groceries',
          icon: '🛒',
          color: '#fff',
          isIncome: false,
        } as any,
      ]);

      expect(categoryRepo.save).toHaveBeenCalled();
    });

    it('rejects adding a second new expense category in the same batch when the user is not Premium', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await expect(
        service.syncCategories(owner, [
          {
            id: 'new_1',
            description: 'Groceries',
            icon: '🛒',
            color: '#fff',
            isIncome: false,
          } as any,
          {
            id: 'new_2',
            description: 'Fun',
            icon: '🎉',
            color: '#fff',
            isIncome: false,
          } as any,
        ]),
      ).rejects.toThrow(ForbiddenException);
      expect(categoryRepo.save).not.toHaveBeenCalled();
    });

    it('rejects adding a new expense category when the owner already has their one free one', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      categoryRepo.find.mockResolvedValue([cat({ id: 'cat-1' })]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await expect(
        service.syncCategories(owner, [
          {
            id: 'new_1',
            description: 'Fun',
            icon: '🎉',
            color: '#fff',
            isIncome: false,
          } as any,
        ]),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects editing the locked (second) expense category while leaving the free (first) one editable', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      const first = cat({ id: 'cat-1', createdAt: new Date('2026-01-01') });
      const second = cat({
        id: 'cat-2',
        description: 'Second',
        createdAt: new Date('2026-02-01'),
      });
      categoryRepo.find.mockResolvedValue([first, second]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      // Editing the free (first) one succeeds.
      await service.syncCategories(owner, [
        {
          id: 'cat-1',
          description: 'Groceries (renamed)',
          icon: '🛒',
          color: '#fff',
          isIncome: false,
        } as any,
      ]);
      expect(categoryRepo.update).toHaveBeenCalled();

      // Editing the locked (second) one is rejected.
      await expect(
        service.syncCategories(owner, [
          {
            id: 'cat-2',
            description: 'Second (renamed)',
            icon: '🛒',
            color: '#fff',
            isIncome: false,
          } as any,
        ]),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects deleting the locked (second) expense category', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      const first = cat({ id: 'cat-1', createdAt: new Date('2026-01-01') });
      const second = cat({ id: 'cat-2', createdAt: new Date('2026-02-01') });
      categoryRepo.find.mockResolvedValue([first, second]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await expect(
        service.syncCategories(owner, [{ id: 'cat-2', deleted: true } as any]),
      ).rejects.toThrow(ForbiddenException);
      expect(categoryRepo.delete).not.toHaveBeenCalled();
    });

    it('allows replacing the one free expense category — deleting it and adding a new one in the same batch', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      const first = cat({ id: 'cat-1', createdAt: new Date('2026-01-01') });
      categoryRepo.find.mockResolvedValue([first]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await service.syncCategories(owner, [
        { id: 'cat-1', deleted: true } as any,
        {
          id: 'new_1',
          description: 'Fun',
          icon: '🎉',
          color: '#fff',
          isIncome: false,
        } as any,
      ]);

      expect(categoryRepo.delete).toHaveBeenCalled();
      expect(categoryRepo.save).toHaveBeenCalled();
    });

    it('allows unrestricted expense category management when the owner is Premium', async () => {
      const { service, categoryRepo, subscriptionsService } = buildService();
      categoryRepo.find.mockResolvedValue([
        cat({ id: 'cat-1', createdAt: new Date('2026-01-01') }),
        cat({ id: 'cat-2', createdAt: new Date('2026-02-01') }),
      ]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('PREMIUM');

      await service.syncCategories(owner, [
        {
          id: 'cat-2',
          description: 'Renamed',
          icon: '🎉',
          color: '#fff',
          isIncome: false,
        } as any,
        {
          id: 'new_1',
          description: 'Third',
          icon: '🎉',
          color: '#fff',
          isIncome: false,
        } as any,
      ]);

      expect(categoryRepo.update).toHaveBeenCalled();
      expect(categoryRepo.save).toHaveBeenCalled();
    });

    it("treats an id the owner doesn't have as a new category: never updates or deletes it", async () => {
      const { service, categoryRepo, expenseRepo, subscriptionsService } =
        buildService();
      categoryRepo.find.mockResolvedValue([cat({ id: 'cat-1' })]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('PREMIUM');

      await service.syncCategories(owner, [
        {
          id: 'someone-elses-cat',
          description: 'Taken over',
          icon: '🎉',
          color: '#fff',
          isIncome: false,
        } as any,
        { ...cat({ id: 'other-cat' }), deleted: true } as any,
      ]);

      expect(categoryRepo.update).not.toHaveBeenCalled();
      expect(categoryRepo.delete).not.toHaveBeenCalled();
      expect(expenseRepo.update).not.toHaveBeenCalled();
      expect(categoryRepo.save).toHaveBeenCalledTimes(1);
      const created = categoryRepo.save.mock.calls[0][0];
      expect(created.id).not.toBe('someone-elses-cat');
      expect(created.ownerId).toBe('user-1');
    });
  });
});
