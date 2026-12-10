import { NotFoundException } from '@nestjs/common';
import { IsNull } from 'typeorm';
import { Wallet } from '../wallets/entities/wallet.entity';
import { Budget } from '../budgets/entities/budget.entity';
import { ExpenseCategory } from '../expense-categories/entities/expense-category.entity';
import { createService } from '../../testing/create-service';
import { OwnershipService } from './ownership.service';

describe('OwnershipService', () => {
  function buildService() {
    const walletRepo = { exists: jest.fn().mockResolvedValue(true) };
    const budgetRepo = { exists: jest.fn().mockResolvedValue(true) };
    const categoryRepo = { findOne: jest.fn() };
    const service = createService(OwnershipService, [
      [Wallet, walletRepo],
      [Budget, budgetRepo],
      [ExpenseCategory, categoryRepo],
    ]);
    return { service, walletRepo, budgetRepo, categoryRepo };
  }

  describe.each([
    ['assertWalletOwned', 'walletRepo', 'Wallet not found'],
    ['assertBudgetOwned', 'budgetRepo', 'Budget not found'],
  ] as const)('%s', (method, repoName, message) => {
    it("accepts the user's own row", async () => {
      const deps = buildService();

      await expect(
        deps.service[method]('row-1', 'user-1'),
      ).resolves.toBeUndefined();
      expect(deps[repoName].exists).toHaveBeenCalledWith({
        where: { id: 'row-1', ownerId: 'user-1' },
      });
    });

    it("reports someone else's row as not found, without echoing the id", async () => {
      const deps = buildService();
      deps[repoName].exists.mockResolvedValue(false);

      await expect(deps.service[method]('victim', 'user-1')).rejects.toThrow(
        new NotFoundException(message),
      );
    });

    it.each([undefined, null, ''])(
      'rejects a blank id (%p) without querying',
      async (id) => {
        const deps = buildService();

        await expect(deps.service[method](id, 'user-1')).rejects.toThrow(
          new NotFoundException(message),
        );
        expect(deps[repoName].exists).not.toHaveBeenCalled();
      },
    );
  });

  describe('assertCategoryOwned', () => {
    it("matches only the user's own or system categories, whatever wallet they were created in", async () => {
      const { service, categoryRepo } = buildService();
      const category = { id: 'cat-1', ownerId: 'user-1', walletId: 'wallet-a' };
      categoryRepo.findOne.mockResolvedValue(category);

      await expect(
        service.assertCategoryOwned('cat-1', 'user-1'),
      ).resolves.toBe(category);
      // No walletId condition: a category from wallet A is usable in any
      // other wallet of the same owner.
      expect(categoryRepo.findOne).toHaveBeenCalledWith({
        where: [
          { id: 'cat-1', ownerId: 'user-1' },
          { id: 'cat-1', ownerId: IsNull() },
        ],
      });
    });

    it("reports someone else's category as not found", async () => {
      const { service, categoryRepo } = buildService();
      categoryRepo.findOne.mockResolvedValue(null);

      await expect(
        service.assertCategoryOwned('cat-other', 'user-1'),
      ).rejects.toThrow(new NotFoundException('Category not found'));
    });

    it('rejects a blank id without querying', async () => {
      const { service, categoryRepo } = buildService();

      await expect(service.assertCategoryOwned('', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(categoryRepo.findOne).not.toHaveBeenCalled();
    });
  });
});
