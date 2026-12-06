import { NotFoundException } from '@nestjs/common';
import { OwnershipService } from '../ownership/ownership.service';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service';
import { createService } from '../../testing/create-service';
import { LinkedIdsService } from './linked-ids.service';

describe('LinkedIdsService', () => {
  function buildService() {
    const ownershipService = {
      assertCategoryOwned: jest.fn().mockResolvedValue({}),
      assertWalletOwned: jest.fn().mockResolvedValue(undefined),
      assertBudgetOwned: jest.fn().mockResolvedValue(undefined),
    };
    const expenseCategoriesService = {
      assertCategoryUsable: jest.fn().mockResolvedValue(undefined),
    };
    const service = createService(LinkedIdsService, [
      [OwnershipService, ownershipService],
      [ExpenseCategoriesService, expenseCategoriesService],
    ]);
    return { service, ownershipService, expenseCategoriesService };
  }

  describe('on create', () => {
    it('checks the category as usable and every wallet and budget id given', async () => {
      const { service, ownershipService, expenseCategoriesService } =
        buildService();

      await service.assertOwned(
        { categoryId: 'cat-1', walletId: 'wallet-1', budgetId: 'budget-1' },
        'user-1',
        { category: 'usable' },
      );

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).toHaveBeenCalledWith('cat-1', 'user-1');
      expect(ownershipService.assertCategoryOwned).not.toHaveBeenCalled();
      expect(ownershipService.assertWalletOwned).toHaveBeenCalledWith(
        'wallet-1',
        'user-1',
      );
      expect(ownershipService.assertBudgetOwned).toHaveBeenCalledWith(
        'budget-1',
        'user-1',
      );
    });

    it("checks only the category's ownership when asked for 'owned'", async () => {
      const { service, ownershipService, expenseCategoriesService } =
        buildService();

      await service.assertOwned({ categoryId: 'cat-1' }, 'user-1', {
        category: 'owned',
      });

      expect(ownershipService.assertCategoryOwned).toHaveBeenCalledWith(
        'cat-1',
        'user-1',
      );
      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).not.toHaveBeenCalled();
    });

    it('always checks the category, even when it is missing', async () => {
      const { service, expenseCategoriesService } = buildService();

      await service.assertOwned({}, 'user-1', { category: 'usable' });

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).toHaveBeenCalledWith(undefined, 'user-1');
    });

    it('skips a blank or null wallet and budget', async () => {
      const { service, ownershipService } = buildService();

      await service.assertOwned(
        { categoryId: 'cat-1', walletId: null, budgetId: '' },
        'user-1',
        { category: 'usable' },
      );

      expect(ownershipService.assertWalletOwned).not.toHaveBeenCalled();
      expect(ownershipService.assertBudgetOwned).not.toHaveBeenCalled();
    });

    it("stops at someone else's wallet without checking the budget", async () => {
      const { service, ownershipService } = buildService();
      ownershipService.assertWalletOwned.mockRejectedValue(
        new NotFoundException('Wallet not found'),
      );

      await expect(
        service.assertOwned(
          { categoryId: 'cat-1', walletId: 'victim', budgetId: 'budget-1' },
          'user-1',
          { category: 'usable' },
        ),
      ).rejects.toThrow(new NotFoundException('Wallet not found'));
      expect(ownershipService.assertBudgetOwned).not.toHaveBeenCalled();
    });
  });

  describe('on update', () => {
    const current = {
      categoryId: 'cat-1',
      walletId: 'wallet-1',
      budgetId: 'budget-1',
    };

    it('skips ids that are unchanged, missing or being detached', async () => {
      const { service, ownershipService, expenseCategoriesService } =
        buildService();

      await service.assertOwned(
        { categoryId: 'cat-1', walletId: null },
        'user-1',
        { category: 'usable', current },
      );

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).not.toHaveBeenCalled();
      expect(ownershipService.assertWalletOwned).not.toHaveBeenCalled();
      expect(ownershipService.assertBudgetOwned).not.toHaveBeenCalled();
    });

    it('checks only the ids that change', async () => {
      const { service, ownershipService, expenseCategoriesService } =
        buildService();

      await service.assertOwned(
        { categoryId: 'cat-2', walletId: 'wallet-1', budgetId: 'budget-2' },
        'user-1',
        { category: 'usable', current },
      );

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).toHaveBeenCalledWith('cat-2', 'user-1');
      expect(ownershipService.assertWalletOwned).not.toHaveBeenCalled();
      expect(ownershipService.assertBudgetOwned).toHaveBeenCalledWith(
        'budget-2',
        'user-1',
      );
    });
  });
});
