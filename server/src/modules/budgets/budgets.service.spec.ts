import { NotFoundException } from '@nestjs/common';
import { BudgetsService } from './budgets.service';
import { NotificationType } from '../notifications/dto/notification.dto';
import { LinkedIdsService } from '../linked-ids/linked-ids.service';
import { OwnershipService } from '../ownership/ownership.service';
import { ExpensesService } from '../expenses/expenses.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Wallet } from '../wallets/entities/wallet.entity';
import { createService } from '../../testing/create-service';
import { Budget } from './entities/budget.entity';

// Every `spent` column must come from the subquery that only sums the
// budget owner's expenses.
function expectOwnerOnlySpent(queryBuilder: any) {
  expect(queryBuilder.addSelect).toHaveBeenCalled();
  for (const [buildSubQuery, alias] of queryBuilder.addSelect.mock.calls) {
    expect(alias).toBe('spent');
    const subQuery: any = {
      select: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
    };
    buildSubQuery(subQuery);
    expect(subQuery.where).toHaveBeenCalledWith('e.budget_id = budget.id');
    expect(subQuery.andWhere).toHaveBeenCalledWith(
      'e.owner_id = budget.owner_id',
    );
  }
}

function buildService(overrides: { budget?: any; spentTotal?: string } = {}) {
  const budget = overrides.budget ?? {
    id: 'budget-1',
    ownerId: 'user-1',
    title: 'Groceries',
    amount: 100,
    thresholdNotified: false,
    isActive: true,
  };

  // checkThreshold reads the budget and its spend in one query.
  const queryBuilder: any = {
    where: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    getRawAndEntities: jest.fn().mockResolvedValue({
      entities: [budget],
      raw: [{ spent: overrides.spentTotal ?? '90' }],
    }),
  };

  const budgetRepository: any = {
    createQueryBuilder: jest.fn(() => queryBuilder),
    update: jest.fn().mockResolvedValue(undefined),
  };

  const expensesService: any = {};
  const usersService: any = {
    findById: jest
      .fn()
      .mockResolvedValue({ id: 'user-1', currency: { symbol: '€' } }),
  };
  const notificationsService: any = {
    create: jest.fn().mockResolvedValue(undefined),
  };

  // Ownership lookups: every category/wallet id belongs to the caller
  // unless a test says otherwise.
  const walletsRepo: any = { exists: jest.fn().mockResolvedValue(true) };
  // `any` so tests can reach the spied method's jest mock API.
  const ownershipService: any = createService(OwnershipService, [
    [Wallet, walletsRepo],
  ]);
  jest
    .spyOn(ownershipService, 'assertCategoryOwned')
    .mockResolvedValue({} as any);
  // A budget's category is only checked for ownership, never through
  // ExpenseCategoriesService's Premium lock.
  const linkedIdsService = createService(LinkedIdsService, [
    [OwnershipService, ownershipService],
  ]);

  const service = createService(BudgetsService, [
    [Budget, budgetRepository],
    [ExpensesService, expensesService],
    [UsersService, usersService],
    [NotificationsService, notificationsService],
    [LinkedIdsService, linkedIdsService],
  ]);

  return {
    service,
    budgetRepository,
    queryBuilder,
    usersService,
    notificationsService,
    ownershipService,
    walletsRepo,
  };
}

describe('BudgetsService.checkThreshold', () => {
  it("reads the budget and only its owner's spend in one query", async () => {
    const { service, queryBuilder } = buildService();

    await service.checkThreshold('budget-1');

    expect(queryBuilder.where).toHaveBeenCalledWith('budget.id = :id', {
      id: 'budget-1',
    });
    // Same spent subquery as the list and detail views.
    expectOwnerOnlySpent(queryBuilder);
    // No category/wallet joins: the threshold check doesn't need them.
    expect(queryBuilder.leftJoinAndSelect).not.toHaveBeenCalled();
  });

  it('does nothing for a budget that does not exist', async () => {
    const { service, queryBuilder, notificationsService } = buildService();
    queryBuilder.getRawAndEntities.mockResolvedValue({
      entities: [],
      raw: [],
    });

    await service.checkThreshold('missing');

    expect(notificationsService.create).not.toHaveBeenCalled();
  });

  it('fires BUDGET_THRESHOLD_WARNING once spend reaches 90% of the limit', async () => {
    const { service, budgetRepository, notificationsService } = buildService({
      spentTotal: '90',
    });

    await service.checkThreshold('budget-1');

    expect(notificationsService.create).toHaveBeenCalledWith(
      'user-1',
      NotificationType.BUDGET_THRESHOLD_WARNING,
      expect.objectContaining({ budgetName: 'Groceries', percent: '90' }),
    );
    expect(budgetRepository.update).toHaveBeenCalledWith('budget-1', {
      thresholdNotified: true,
    });
  });

  it('does not notify when spend is below 90%', async () => {
    const { service, notificationsService } = buildService({
      spentTotal: '89.99',
    });

    await service.checkThreshold('budget-1');

    expect(notificationsService.create).not.toHaveBeenCalled();
  });

  it('does not notify for a paused budget', async () => {
    const { service, notificationsService } = buildService({
      budget: {
        id: 'budget-1',
        ownerId: 'user-1',
        title: 'Groceries',
        amount: 100,
        thresholdNotified: false,
        isActive: false,
      },
      spentTotal: '95',
    });

    await service.checkThreshold('budget-1');

    expect(notificationsService.create).not.toHaveBeenCalled();
  });

  it('is idempotent — never notifies twice for the same budget period', async () => {
    const { service, notificationsService } = buildService({
      budget: {
        id: 'budget-1',
        ownerId: 'user-1',
        title: 'Groceries',
        amount: 100,
        thresholdNotified: true,
      },
      spentTotal: '95',
    });

    await service.checkThreshold('budget-1');

    expect(notificationsService.create).not.toHaveBeenCalled();
  });
});

// The centralized "Manage budgets" flows: explicit-field update (replacing
// the old repository.merge(budget, { ...dto }) — see update()'s own
// comment), pause/resume, and ownership enforcement. Needs a richer
// budgetRepository mock than checkThreshold's above, since update/pause/
// resume/create all go through findOneOrFail's query builder rather than a
// plain findOne.
function buildManagementService(budget: any) {
  const queryBuilder: any = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getRawAndEntities: jest.fn().mockResolvedValue({
      entities: budget ? [budget] : [],
      raw: [{ spent: '0' }],
    }),
  };

  const budgetRepository: any = {
    createQueryBuilder: jest.fn(() => queryBuilder),
    // pause()/resume() use this lightweight findOne (id/ownerId/isActive
    // only) instead of the heavy createQueryBuilder-based findOneOrFail —
    // see BudgetsService.findActiveFlagOrFail.
    findOne: jest.fn().mockResolvedValue(budget),
    create: jest.fn((x: any) => x),
    save: jest.fn(async (x: any) => x),
    update: jest.fn().mockResolvedValue(undefined),
    remove: jest.fn().mockResolvedValue(undefined),
  };

  const expensesService: any = {
    clearBudgetIdOutsideDateRange: jest.fn().mockResolvedValue(undefined),
    clearBudgetId: jest.fn().mockResolvedValue(undefined),
  };
  const usersService: any = { findById: jest.fn() };
  const notificationsService: any = { create: jest.fn() };

  // Ownership lookups: every category/wallet id belongs to the caller
  // unless a test says otherwise.
  const walletsRepo: any = { exists: jest.fn().mockResolvedValue(true) };
  // `any` so tests can reach the spied method's jest mock API.
  const ownershipService: any = createService(OwnershipService, [
    [Wallet, walletsRepo],
  ]);
  jest
    .spyOn(ownershipService, 'assertCategoryOwned')
    .mockResolvedValue({} as any);
  // A budget's category is only checked for ownership, never through
  // ExpenseCategoriesService's Premium lock.
  const linkedIdsService = createService(LinkedIdsService, [
    [OwnershipService, ownershipService],
  ]);

  const service = createService(BudgetsService, [
    [Budget, budgetRepository],
    [ExpensesService, expensesService],
    [UsersService, usersService],
    [NotificationsService, notificationsService],
    [LinkedIdsService, linkedIdsService],
  ]);

  return {
    service,
    budgetRepository,
    expensesService,
    queryBuilder,
    ownershipService,
    walletsRepo,
  };
}

describe('BudgetsService management (edit / pause / resume / ownership)', () => {
  const baseBudget = {
    id: 'budget-1',
    ownerId: 'user-1',
    title: 'Groceries',
    amount: 100,
    frequency: 'monthly',
    type: 'standard',
    walletId: 'wallet-1',
    categoryId: 'cat-food',
    category: {
      id: 'cat-food',
      code: 'food',
      description: 'Food',
      icon: '🍔',
      color: '#000',
    },
    dayOfMonth: 1,
    startDate: new Date('2026-09-01T12:00:00.000Z'),
    endDate: new Date('2026-09-30T12:00:00.000Z'),
    thresholdNotified: false,
    isActive: true,
  };

  describe('create', () => {
    it('always creates a new budget as active', async () => {
      const { service, budgetRepository } = buildManagementService(null);

      await service.create('user-1', {
        title: 'Rent',
        amount: 500,
        frequency: 'monthly',
        startDate: '2026-09-01T00:00:00.000Z',
        endDate: '2026-09-30T00:00:00.000Z',
        type: 'standard',
        walletId: 'wallet-1',
        categoryId: 'cat-housing',
      });

      expect(budgetRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ ownerId: 'user-1', isActive: true }),
      );
    });
  });

  describe('update', () => {
    it('updates only the requested fields, leaving ownerId and isActive untouched', async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
      });

      await service.update('budget-1', 'user-1', { amount: 150 } as any);

      const saved = budgetRepository.save.mock.calls[0][0];
      expect(saved.amount).toBe(150);
      expect(saved.ownerId).toBe('user-1');
      expect(saved.isActive).toBe(true);
      expect(saved.title).toBe('Groceries');
    });

    it('ignores an ownerId/isActive injected into the request body — only the whitelisted fields are ever read', async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
      });

      await service.update('budget-1', 'user-1', {
        amount: 200,
        ownerId: 'attacker-id',
        isActive: false,
      } as any);

      const saved = budgetRepository.save.mock.calls[0][0];
      expect(saved.ownerId).toBe('user-1');
      expect(saved.isActive).toBe(true);
    });

    it("rejects modifying another user's budget", async () => {
      const { service } = buildManagementService({
        ...baseBudget,
        ownerId: 'real-owner',
      });

      await expect(
        service.update('budget-1', 'someone-else', { amount: 150 } as any),
      ).rejects.toThrow(`You don't have access to this budget`);
    });

    it('throws for a budget that does not exist', async () => {
      const { service } = buildManagementService(null);

      await expect(
        service.update('missing', 'user-1', { amount: 150 } as any),
      ).rejects.toThrow('Budget missing not found');
    });
  });

  describe('spent', () => {
    it("only sums the budget owner's expenses in the detail and list views", async () => {
      const { service, queryBuilder } = buildManagementService({
        ...baseBudget,
      });

      // renewExpiredBudgets reuses the same query builder: nothing expired.
      queryBuilder.getMany = jest.fn().mockResolvedValue([]);

      await service.findAllByUserAndWallet('user-1');
      // update() reads the budget back through findOneOrFail.
      await service.update('budget-1', 'user-1', { amount: 150 } as any);

      expectOwnerOnlySpent(queryBuilder);
    });
  });

  describe('category and wallet ownership', () => {
    const createDto: any = {
      title: 'Rent',
      amount: 500,
      frequency: 'monthly',
      type: 'standard',
      walletId: 'wallet-1',
      categoryId: 'cat-housing',
    };

    it('checks category and wallet against the owner on create', async () => {
      const { service, ownershipService, walletsRepo } =
        buildManagementService(null);

      await service.create('user-1', createDto);

      expect(ownershipService.assertCategoryOwned).toHaveBeenCalledWith(
        'cat-housing',
        'user-1',
      );
      expect(walletsRepo.exists).toHaveBeenCalledWith({
        where: { id: 'wallet-1', ownerId: 'user-1' },
      });
    });

    it("rejects someone else's category or wallet on create without saving", async () => {
      const { service, budgetRepository, ownershipService, walletsRepo } =
        buildManagementService(null);

      ownershipService.assertCategoryOwned.mockRejectedValueOnce(
        new NotFoundException(),
      );
      await expect(
        service.create('user-1', { ...createDto, categoryId: 'victim-cat' }),
      ).rejects.toThrow(NotFoundException);

      walletsRepo.exists.mockResolvedValue(false);
      await expect(
        service.create('user-1', { ...createDto, walletId: 'victim-wallet' }),
      ).rejects.toThrow(NotFoundException);

      expect(budgetRepository.save).not.toHaveBeenCalled();
    });

    it("rejects re-pointing a budget at someone else's category or wallet", async () => {
      const { service, budgetRepository, ownershipService, walletsRepo } =
        buildManagementService({ ...baseBudget });

      ownershipService.assertCategoryOwned.mockRejectedValueOnce(
        new NotFoundException(),
      );
      await expect(
        service.update('budget-1', 'user-1', {
          categoryId: 'victim-cat',
        } as any),
      ).rejects.toThrow(NotFoundException);

      walletsRepo.exists.mockResolvedValue(false);
      await expect(
        service.update('budget-1', 'user-1', {
          walletId: 'victim-wallet',
        } as any),
      ).rejects.toThrow(NotFoundException);

      expect(budgetRepository.save).not.toHaveBeenCalled();
    });

    it('does not re-check a category or wallet that is not changing', async () => {
      const { service, budgetRepository, ownershipService, walletsRepo } =
        buildManagementService({ ...baseBudget });

      await service.update('budget-1', 'user-1', {
        categoryId: 'cat-food',
        walletId: 'wallet-1',
        amount: 150,
      } as any);

      expect(ownershipService.assertCategoryOwned).not.toHaveBeenCalled();
      expect(walletsRepo.exists).not.toHaveBeenCalled();
      expect(budgetRepository.save).toHaveBeenCalled();
    });

    it('keeps the current wallet and title when the edit form sends them blank', async () => {
      const { service, budgetRepository, walletsRepo } = buildManagementService(
        { ...baseBudget, title: 'Food' },
      );

      // BudgetForm falls back to "" when it has no wallet or label.
      await service.update('budget-1', 'user-1', {
        walletId: '',
        title: '',
      } as any);

      expect(walletsRepo.exists).not.toHaveBeenCalled();
      expect(budgetRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ walletId: 'wallet-1', title: 'Food' }),
      );
    });
  });

  describe('pause / resume', () => {
    it('pause deactivates an active budget', async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
        isActive: true,
      });

      await service.pause('budget-1', 'user-1');

      expect(budgetRepository.update).toHaveBeenCalledWith(
        'budget-1',
        expect.objectContaining({ isActive: false }),
      );
    });

    // Performance regression: pause()/resume() used to go through
    // findOneOrFail's category/wallet joins + "spent" SUM subquery just to
    // check ownership and isActive. They now use a lightweight findOne
    // instead, and never touch the heavy createQueryBuilder path at all.
    it('uses the lightweight findOne, not the heavy createQueryBuilder/joins path', async () => {
      const { service, budgetRepository, queryBuilder } =
        buildManagementService({
          ...baseBudget,
          isActive: true,
        });

      await service.pause('budget-1', 'user-1');
      await service.resume('budget-1', 'user-1');

      expect(budgetRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'budget-1' },
        select: ['id', 'ownerId', 'isActive'],
      });
      expect(budgetRepository.createQueryBuilder).not.toHaveBeenCalled();
      expect(queryBuilder.leftJoinAndSelect).not.toHaveBeenCalled();
    });

    it('pause is a no-op when already paused', async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
        isActive: false,
      });

      await service.pause('budget-1', 'user-1');

      expect(budgetRepository.update).not.toHaveBeenCalled();
    });

    it('resume reactivates a paused budget', async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
        isActive: false,
      });

      await service.resume('budget-1', 'user-1');

      expect(budgetRepository.update).toHaveBeenCalledWith(
        'budget-1',
        expect.objectContaining({ isActive: true }),
      );
    });

    it('resume is a no-op when already active', async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
        isActive: true,
      });

      await service.resume('budget-1', 'user-1');

      expect(budgetRepository.update).not.toHaveBeenCalled();
    });

    it("rejects pausing another user's budget", async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
        ownerId: 'real-owner',
      });

      await expect(service.pause('budget-1', 'someone-else')).rejects.toThrow(
        `You don't have access to this budget`,
      );
      expect(budgetRepository.update).not.toHaveBeenCalled();
    });

    it("rejects resuming another user's budget", async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
        ownerId: 'real-owner',
        isActive: false,
      });

      await expect(service.resume('budget-1', 'someone-else')).rejects.toThrow(
        `You don't have access to this budget`,
      );
      expect(budgetRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('clears budgetId off its expenses before removing the budget', async () => {
      const { service, budgetRepository, expensesService } =
        buildManagementService({ ...baseBudget });

      await service.remove('budget-1', 'user-1');

      expect(expensesService.clearBudgetId).toHaveBeenCalledWith('budget-1');
      expect(budgetRepository.remove).toHaveBeenCalled();
    });

    it("rejects deleting another user's budget", async () => {
      const { service, budgetRepository } = buildManagementService({
        ...baseBudget,
        ownerId: 'real-owner',
      });

      await expect(service.remove('budget-1', 'someone-else')).rejects.toThrow(
        `You don't have access to this budget`,
      );
      expect(budgetRepository.remove).not.toHaveBeenCalled();
    });
  });
});

describe('BudgetsService.create', () => {
  const dto: any = {
    title: 'Groceries',
    amount: 100,
    frequency: 'monthly',
    type: 'standard',
    walletId: 'wallet-1',
    categoryId: 'cat-1',
    dayOfMonth: 5,
  };

  function setup() {
    const { service, budgetRepository } = buildService();
    budgetRepository.create = jest.fn((x: any) => x);
    budgetRepository.save = jest.fn(async (x: any) => x);
    return { service, saved: () => budgetRepository.save.mock.calls[0][0] };
  }

  it('ignores any column or relation that is not part of a budget creation', async () => {
    const { service, saved } = setup();

    await service.create('user-1', {
      ...dto,
      id: 'victim-budget',
      ownerId: 'victim',
      owner: { id: 'victim' },
      wallet: { id: 'victim-wallet' },
      category: { id: 'victim-category' },
      thresholdNotified: true,
      isActive: false,
    });

    expect(saved().id).toMatch(/^[0-9a-f-]{36}$/);
    expect(saved().ownerId).toBe('user-1');
    expect(saved().isActive).toBe(true);
    for (const key of ['owner', 'wallet', 'category', 'thresholdNotified']) {
      expect(saved()).not.toHaveProperty(key);
    }
  });

  it('keeps every field the app sends for a standard budget', async () => {
    const { service, saved } = setup();

    await service.create('user-1', dto);

    expect(saved()).toMatchObject(dto);
  });

  it('keeps the custom dates of a long budget', async () => {
    const { service, saved } = setup();

    await service.create('user-1', {
      ...dto,
      type: 'long',
      startDate: '2026-01-01',
      endDate: '2026-06-30',
    });

    expect(saved().startDate).toEqual(new Date('2026-01-01'));
    expect(saved().endDate).toEqual(new Date('2026-06-30'));
  });
});
