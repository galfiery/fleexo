import { NotFoundException } from '@nestjs/common';
import { assertLinkedIdsOwned, LinkedIdsCheckers } from './linked-ids';

describe('assertLinkedIdsOwned', () => {
  function buildCheckers() {
    const categories = {
      assertCategoryUsable: jest.fn().mockResolvedValue(undefined),
      assertCategoryOwned: jest.fn().mockResolvedValue({}),
    };
    const walletRepo = { exists: jest.fn().mockResolvedValue(true) };
    const budgetRepo = { exists: jest.fn().mockResolvedValue(true) };
    const checkers = {
      categories,
      walletRepo,
      budgetRepo,
    } as unknown as LinkedIdsCheckers;
    return { checkers, categories, walletRepo, budgetRepo };
  }

  describe('on create', () => {
    it('checks the category as usable and every wallet and budget id given', async () => {
      const { checkers, categories, walletRepo, budgetRepo } = buildCheckers();

      await assertLinkedIdsOwned(
        checkers,
        { categoryId: 'cat-1', walletId: 'wallet-1', budgetId: 'budget-1' },
        'user-1',
        { category: 'usable' },
      );

      expect(categories.assertCategoryUsable).toHaveBeenCalledWith(
        'cat-1',
        'user-1',
      );
      expect(categories.assertCategoryOwned).not.toHaveBeenCalled();
      expect(walletRepo.exists).toHaveBeenCalledWith({
        where: { id: 'wallet-1', ownerId: 'user-1' },
      });
      expect(budgetRepo.exists).toHaveBeenCalledWith({
        where: { id: 'budget-1', ownerId: 'user-1' },
      });
    });

    it("checks only the category's ownership when asked for 'owned'", async () => {
      const { checkers, categories } = buildCheckers();

      await assertLinkedIdsOwned(checkers, { categoryId: 'cat-1' }, 'user-1', {
        category: 'owned',
      });

      expect(categories.assertCategoryOwned).toHaveBeenCalledWith(
        'cat-1',
        'user-1',
      );
      expect(categories.assertCategoryUsable).not.toHaveBeenCalled();
    });

    it('always checks the category, even when it is missing', async () => {
      const { checkers, categories } = buildCheckers();

      await assertLinkedIdsOwned(checkers, {}, 'user-1', {
        category: 'usable',
      });

      expect(categories.assertCategoryUsable).toHaveBeenCalledWith(
        undefined,
        'user-1',
      );
    });

    it('skips a blank or null wallet and budget', async () => {
      const { checkers, walletRepo, budgetRepo } = buildCheckers();

      await assertLinkedIdsOwned(
        checkers,
        { categoryId: 'cat-1', walletId: null, budgetId: '' },
        'user-1',
        { category: 'usable' },
      );

      expect(walletRepo.exists).not.toHaveBeenCalled();
      expect(budgetRepo.exists).not.toHaveBeenCalled();
    });

    it("rejects someone else's wallet without checking the budget", async () => {
      const { checkers, walletRepo, budgetRepo } = buildCheckers();
      walletRepo.exists.mockResolvedValue(false);

      await expect(
        assertLinkedIdsOwned(
          checkers,
          { categoryId: 'cat-1', walletId: 'victim', budgetId: 'budget-1' },
          'user-1',
          { category: 'usable' },
        ),
      ).rejects.toThrow(new NotFoundException('Wallet not found'));
      expect(budgetRepo.exists).not.toHaveBeenCalled();
    });

    it("rejects someone else's budget", async () => {
      const { checkers, budgetRepo } = buildCheckers();
      budgetRepo.exists.mockResolvedValue(false);

      await expect(
        assertLinkedIdsOwned(
          checkers,
          { categoryId: 'cat-1', budgetId: 'victim' },
          'user-1',
          { category: 'usable' },
        ),
      ).rejects.toThrow(new NotFoundException('Budget not found'));
    });
  });

  describe('on update', () => {
    const current = {
      categoryId: 'cat-1',
      walletId: 'wallet-1',
      budgetId: 'budget-1',
    };

    it('skips ids that are unchanged, missing or being detached', async () => {
      const { checkers, categories, walletRepo, budgetRepo } = buildCheckers();

      await assertLinkedIdsOwned(
        checkers,
        { categoryId: 'cat-1', walletId: null },
        'user-1',
        { category: 'usable', current },
      );

      expect(categories.assertCategoryUsable).not.toHaveBeenCalled();
      expect(walletRepo.exists).not.toHaveBeenCalled();
      expect(budgetRepo.exists).not.toHaveBeenCalled();
    });

    it('checks only the ids that change', async () => {
      const { checkers, categories, walletRepo, budgetRepo } = buildCheckers();

      await assertLinkedIdsOwned(
        checkers,
        { categoryId: 'cat-2', walletId: 'wallet-1', budgetId: 'budget-2' },
        'user-1',
        { category: 'usable', current },
      );

      expect(categories.assertCategoryUsable).toHaveBeenCalledWith(
        'cat-2',
        'user-1',
      );
      expect(walletRepo.exists).not.toHaveBeenCalled();
      expect(budgetRepo.exists).toHaveBeenCalledWith({
        where: { id: 'budget-2', ownerId: 'user-1' },
      });
    });
  });

  it('fails loudly when an id arrives without the repository to check it', async () => {
    const { categories } = buildCheckers();
    const checkers = { categories } as unknown as LinkedIdsCheckers;

    await expect(
      assertLinkedIdsOwned(
        checkers,
        { categoryId: 'cat-1', walletId: 'wallet-1' },
        'user-1',
        { category: 'usable' },
      ),
    ).rejects.toThrow('walletRepo is required');
  });
});
