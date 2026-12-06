import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { LinkedIdsService } from '../linked-ids/linked-ids.service';
import { OwnershipService } from '../ownership/ownership.service';
import { UsersService } from '../users/users.service';
import { RecurringTransactionsService } from '../recurring-transactions/recurring-transactions.service';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service';
import { BudgetsService } from '../budgets/budgets.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CurrenciesService } from '../currencies/currencies.service';
import { Wallet } from '../wallets/entities/wallet.entity';
import { Budget } from '../budgets/entities/budget.entity';
import { createService } from '../../testing/create-service';
import { Expense } from './entities/expense.entity';

describe('ExpensesService', () => {
  function buildService() {
    const monthlyTotalQueryBuilder: any = {
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getRawOne: jest.fn().mockResolvedValue({ total: '0' }),
    };
    const expensesRepo: any = {
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((x: any) => x),
      save: jest.fn(async (x: any) => x),
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(() => monthlyTotalQueryBuilder),
    };
    const usersService: any = {
      findById: jest.fn().mockResolvedValue({
        id: 'user-1',
        currencyId: 'eur',
        currency: { id: 'eur', symbol: '€' },
      }),
    };
    const recurringTransactionsService: any = {
      generateDueOccurrencesForUser: jest.fn().mockResolvedValue(undefined),
    };
    const expenseCategoriesService: any = {
      assertCategoryUsable: jest.fn().mockResolvedValue(undefined),
    };
    const budgetsService: any = {
      checkThreshold: jest.fn().mockResolvedValue(undefined),
    };
    const notificationsService: any = {
      existsSince: jest.fn().mockResolvedValue(false),
      create: jest.fn().mockResolvedValue(undefined),
    };
    // Defaults to "every currency id is valid" so existing tests (none of
    // which care about currency validation) don't need to know about it.
    // Tests that specifically exercise currency handling override getById.
    // resolveCurrencyId mirrors the real CurrenciesService implementation
    // (delegating to this same mocked getById) rather than just being a
    // bare stub — ExpensesService no longer does this validation itself,
    // so the mock has to actually do it for these tests to mean anything.
    const getById = jest.fn().mockResolvedValue({ id: 'eur', code: 'EUR' });
    const currenciesService: any = {
      getById,
      resolveCurrencyId: jest.fn(
        async (requested: string | null | undefined, fallback?: string) => {
          const trimmed = requested?.trim();
          if (!trimmed) {
            if (fallback) return fallback;
            throw new BadRequestException(
              `Currency '${requested ?? ''}' does not exist`,
            );
          }
          const currency = await getById(trimmed);
          if (!currency) {
            throw new BadRequestException(
              `Currency '${trimmed}' does not exist`,
            );
          }
          return trimmed;
        },
      ),
    };

    // Ownership lookups: every wallet/budget id belongs to the caller unless
    // a test says otherwise.
    const walletsRepo: any = { exists: jest.fn().mockResolvedValue(true) };
    const budgetsRepo: any = { exists: jest.fn().mockResolvedValue(true) };

    const linkedIdsService = createService(LinkedIdsService, [
      [
        OwnershipService,
        createService(OwnershipService, [
          [Wallet, walletsRepo],
          [Budget, budgetsRepo],
        ]),
      ],
      [ExpenseCategoriesService, expenseCategoriesService],
    ]);

    const service = createService(ExpensesService, [
      [Expense, expensesRepo],
      [UsersService, usersService],
      [RecurringTransactionsService, recurringTransactionsService],
      [LinkedIdsService, linkedIdsService],
      [BudgetsService, budgetsService],
      [NotificationsService, notificationsService],
      [CurrenciesService, currenciesService],
    ]);

    return {
      service,
      walletsRepo,
      budgetsRepo,
      expensesRepo,
      recurringTransactionsService,
      usersService,
      expenseCategoriesService,
      budgetsService,
      notificationsService,
      currenciesService,
    };
  }

  it('triggers the lazy recurring-transaction catch-up before listing personal expenses (same pattern as BudgetsService.renewExpiredBudgets)', async () => {
    const { service, recurringTransactionsService, expensesRepo } =
      buildService();

    await service.getExpenses('user-1');

    expect(
      recurringTransactionsService.generateDueOccurrencesForUser,
    ).toHaveBeenCalledWith('user-1');
    expect(expensesRepo.find).toHaveBeenCalled();
  });

  it("triggers the catch-up before listing all of a user's expenses too", async () => {
    const { service, recurringTransactionsService } = buildService();

    await service.getAllExpensesByUser('user-1');

    expect(
      recurringTransactionsService.generateDueOccurrencesForUser,
    ).toHaveBeenCalledWith('user-1');
  });

  describe('category usability (locked income categories)', () => {
    it('checks the category before creating an expense, and rejects when it is locked', async () => {
      const { service, expenseCategoriesService, expensesRepo } =
        buildService();
      expenseCategoriesService.assertCategoryUsable.mockRejectedValue(
        new ForbiddenException('locked'),
      );

      await expect(
        service.createExpense(
          {
            description: 'Salary',
            ownerId: 'user-1',
            categoryId: 'cat-income-locked',
            amount: 100,
            isIncome: true,
            date: '2026-09-01',
          } as any,
          'user-1',
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).toHaveBeenCalledWith('cat-income-locked', 'user-1');
      expect(expensesRepo.save).not.toHaveBeenCalled();
    });

    it('creates the expense when the category is usable', async () => {
      const { service, expensesRepo } = buildService();

      await service.createExpense(
        {
          description: 'Groceries',
          ownerId: 'user-1',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
        } as any,
        'user-1',
      );

      expect(expensesRepo.save).toHaveBeenCalled();
    });

    it('re-checks the category on update only when it actually changes', async () => {
      const { service, expensesRepo, expenseCategoriesService } =
        buildService();
      expensesRepo.findOne.mockResolvedValue({
        id: 'exp-1',
        ownerId: 'user-1',
        categoryId: 'cat-food',
      });

      await service.updateExpense(
        'exp-1',
        { description: 'renamed' } as any,
        'user-1',
      );

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).not.toHaveBeenCalled();
    });

    it('rejects re-pointing an existing expense at a locked income category', async () => {
      const { service, expensesRepo, expenseCategoriesService } =
        buildService();
      expensesRepo.findOne.mockResolvedValue({
        id: 'exp-1',
        ownerId: 'user-1',
        categoryId: 'cat-food',
      });
      expenseCategoriesService.assertCategoryUsable.mockRejectedValue(
        new ForbiddenException('locked'),
      );

      await expect(
        service.updateExpense(
          'exp-1',
          { categoryId: 'cat-income-locked' } as any,
          'user-1',
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).toHaveBeenCalledWith('cat-income-locked', 'user-1');
    });
  });

  describe('wallet and budget ownership', () => {
    const baseDto = {
      description: 'Groceries',
      categoryId: 'cat-food',
      amount: 20,
      date: '2026-09-01',
    };

    it('checks wallet and budget against the authenticated user on create', async () => {
      const { service, walletsRepo, budgetsRepo, expensesRepo } =
        buildService();

      await service.createExpense(
        { ...baseDto, walletId: 'wallet-1', budgetId: 'budget-1' } as any,
        'user-1',
      );

      expect(walletsRepo.exists).toHaveBeenCalledWith({
        where: { id: 'wallet-1', ownerId: 'user-1' },
      });
      expect(budgetsRepo.exists).toHaveBeenCalledWith({
        where: { id: 'budget-1', ownerId: 'user-1' },
      });
      expect(expensesRepo.save).toHaveBeenCalled();
    });

    it("rejects someone else's wallet on create without saving", async () => {
      const { service, walletsRepo, expensesRepo } = buildService();
      walletsRepo.exists.mockResolvedValue(false);

      await expect(
        service.createExpense(
          { ...baseDto, walletId: 'victim-wallet' } as any,
          'user-1',
        ),
      ).rejects.toThrow(new NotFoundException('Wallet not found'));
      expect(expensesRepo.save).not.toHaveBeenCalled();
    });

    it("rejects someone else's budget on create without saving or touching its threshold", async () => {
      const { service, budgetsRepo, expensesRepo, budgetsService } =
        buildService();
      budgetsRepo.exists.mockResolvedValue(false);

      await expect(
        service.createExpense(
          { ...baseDto, budgetId: 'victim-budget' } as any,
          'user-1',
        ),
      ).rejects.toThrow(new NotFoundException('Budget not found'));
      expect(expensesRepo.save).not.toHaveBeenCalled();
      expect(budgetsService.checkThreshold).not.toHaveBeenCalled();
    });

    it('skips the checks when no wallet or budget is given', async () => {
      const { service, walletsRepo, budgetsRepo } = buildService();

      await service.createExpense(
        { ...baseDto, walletId: null, budgetId: null } as any,
        'user-1',
      );

      expect(walletsRepo.exists).not.toHaveBeenCalled();
      expect(budgetsRepo.exists).not.toHaveBeenCalled();
    });

    it("rejects re-pointing an expense at someone else's wallet or budget", async () => {
      const { service, expensesRepo, walletsRepo, budgetsRepo } =
        buildService();
      expensesRepo.findOne.mockResolvedValue({
        id: 'exp-1',
        ownerId: 'user-1',
        walletId: 'wallet-1',
        budgetId: 'budget-1',
      });
      walletsRepo.exists.mockResolvedValue(false);
      budgetsRepo.exists.mockResolvedValue(false);

      await expect(
        service.updateExpense(
          'exp-1',
          { walletId: 'victim-wallet' } as any,
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.updateExpense(
          'exp-1',
          { budgetId: 'victim-budget' } as any,
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);
      expect(expensesRepo.save).not.toHaveBeenCalled();
    });

    it('does not re-check an unchanged wallet/budget, and always allows detaching them', async () => {
      const { service, expensesRepo, walletsRepo, budgetsRepo } =
        buildService();
      expensesRepo.findOne.mockResolvedValue({
        id: 'exp-1',
        ownerId: 'user-1',
        walletId: 'wallet-1',
        budgetId: 'budget-1',
      });

      await service.updateExpense(
        'exp-1',
        { walletId: 'wallet-1', budgetId: 'budget-1' } as any,
        'user-1',
      );
      await service.updateExpense(
        'exp-1',
        { walletId: null, budgetId: null } as any,
        'user-1',
      );

      expect(walletsRepo.exists).not.toHaveBeenCalled();
      expect(budgetsRepo.exists).not.toHaveBeenCalled();
      expect(expensesRepo.save).toHaveBeenCalledTimes(2);
    });

    it('keeps NOT NULL fields on a blank value and treats a blank wallet/budget as detaching', async () => {
      const { service, expensesRepo, expenseCategoriesService, walletsRepo } =
        buildService();
      expensesRepo.findOne.mockResolvedValue({
        id: 'exp-1',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 10,
        date: '2026-09-01',
        walletId: 'wallet-1',
        budgetId: 'budget-1',
      });

      await service.updateExpense(
        'exp-1',
        {
          categoryId: '',
          amount: null,
          date: '',
          walletId: '',
          budgetId: '',
        } as any,
        'user-1',
      );

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).not.toHaveBeenCalled();
      expect(walletsRepo.exists).not.toHaveBeenCalled();
      expect(expensesRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          categoryId: 'cat-food',
          amount: 10,
          date: '2026-09-01',
          walletId: null,
          budgetId: null,
        }),
      );
    });
  });

  describe('expense owner', () => {
    const dto: any = {
      description: 'Dinner',
      ownerId: 'body-user',
      categoryId: 'cat-food',
      amount: 20,
      date: '2026-09-01',
    };

    it('ignores the body ownerId and uses the authenticated user', async () => {
      const { service } = buildService();

      const saved = await service.createExpense(dto, 'user-1');

      expect(saved.ownerId).toBe('user-1');
    });

    it('uses the group and payer passed by the caller', async () => {
      const { service } = buildService();

      const saved = await service.createExpense(dto, 'user-1', {
        groupId: 'group-1',
        payerId: 'payer-1',
      });

      expect(saved.ownerId).toBe('payer-1');
      expect(saved.groupId).toBe('group-1');
    });

    it('ignores a groupId in the body', async () => {
      const { service } = buildService();

      const saved = await service.createExpense(
        { ...dto, groupId: 'group-1' },
        'user-1',
      );

      expect(saved.groupId).toBeUndefined();
    });
  });

  describe('side-effect checks after a write', () => {
    it('checks the budget threshold when the expense is linked to a budget', async () => {
      const { service, budgetsService } = buildService();

      await service.createExpense(
        {
          description: 'Groceries',
          ownerId: 'user-1',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
          budgetId: 'budget-1',
        } as any,
        'user-1',
      );

      expect(budgetsService.checkThreshold).toHaveBeenCalledWith('budget-1');
    });

    it('skips the budget check when the expense has no budget', async () => {
      const { service, budgetsService } = buildService();

      await service.createExpense(
        {
          description: 'Groceries',
          ownerId: 'user-1',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
        } as any,
        'user-1',
      );

      expect(budgetsService.checkThreshold).not.toHaveBeenCalled();
    });

    it('skips the monthly-limit check for group expenses', async () => {
      const { service, notificationsService } = buildService();

      await service.createExpense(
        {
          description: 'Dinner',
          ownerId: 'user-1',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
        } as any,
        'user-1',
        { groupId: 'group-1', payerId: 'user-1' },
      );

      expect(notificationsService.existsSince).not.toHaveBeenCalled();
    });

    it("fires MONTHLY_EXPENSE_LIMIT_EXCEEDED once this month's total overtakes last month's", async () => {
      const { service, expensesRepo, notificationsService } = buildService();
      jest.useFakeTimers().setSystemTime(new Date('2026-09-15T00:00:00.000Z'));

      const queryBuilder = expensesRepo.createQueryBuilder();
      queryBuilder.getRawOne
        .mockResolvedValueOnce({ total: '150' }) // current month
        .mockResolvedValueOnce({ total: '100' }); // previous month

      await service.createExpense(
        {
          description: 'Rent',
          ownerId: 'user-1',
          categoryId: 'cat-housing',
          amount: 150,
          date: '2026-09-15',
        } as any,
        'user-1',
      );

      expect(notificationsService.create).toHaveBeenCalledWith(
        'user-1',
        'expense.monthlyLimitExceeded',
        expect.objectContaining({ current: '€150.00', previous: '€100.00' }),
      );

      jest.useRealTimers();
    });

    it('does not re-notify within the same month once already notified', async () => {
      const { service, notificationsService } = buildService();
      notificationsService.existsSince.mockResolvedValue(true);

      await service.createExpense(
        {
          description: 'Rent',
          ownerId: 'user-1',
          categoryId: 'cat-housing',
          amount: 150,
          date: new Date().toISOString().slice(0, 10),
        } as any,
        'user-1',
      );

      expect(notificationsService.create).not.toHaveBeenCalled();
    });
  });

  // Regression coverage for a production incident: PATCH /expenses/:id
  // failed with MySQL ER_NO_REFERENCED_ROW_2 ("Cannot add or update a
  // child row: a foreign key constraint fails ... expense_currency_fk")
  // because the request body carried `currencyId: ''` (the frontend falls
  // back to `user?.currency?.id || ""` before the logged-in user's own
  // currency has loaded) and it was assigned to the entity as-is.
  describe('currencyId handling (regression: ER_NO_REFERENCED_ROW_2)', () => {
    function mockExistingExpense(
      expensesRepo: any,
      currencyId = 'existing-currency',
    ) {
      expensesRepo.findOne.mockResolvedValue({
        id: 'exp-1',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        currencyId,
      });
    }

    it('leaves the currency untouched when currencyId is omitted from the update payload', async () => {
      const { service, expensesRepo, currenciesService } = buildService();
      mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        { description: 'renamed' } as any,
        'user-1',
      );

      expect(saved.currencyId).toBe('existing-currency');
      expect(currenciesService.getById).not.toHaveBeenCalled();
    });

    it('updates the currency when a valid currencyId is provided', async () => {
      const { service, expensesRepo, currenciesService } = buildService();
      mockExistingExpense(expensesRepo);
      currenciesService.getById.mockResolvedValue({ id: 'usd', code: 'USD' });

      const saved = await service.updateExpense(
        'exp-1',
        { currencyId: 'usd' } as any,
        'user-1',
      );

      expect(saved.currencyId).toBe('usd');
      expect(currenciesService.getById).toHaveBeenCalledWith('usd');
    });

    it('never persists currencyId as an empty string — keeps the existing currency instead', async () => {
      const { service, expensesRepo } = buildService();
      mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        { currencyId: '' } as any,
        'user-1',
      );

      expect(saved.currencyId).toBe('existing-currency');
      expect(saved.currencyId).not.toBe('');
    });

    it('treats an explicit currencyId: null the same as blank — keeps the existing currency', async () => {
      const { service, expensesRepo } = buildService();
      mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        { currencyId: null } as any,
        'user-1',
      );

      expect(saved.currencyId).toBe('existing-currency');
    });

    it('rejects an update with a non-blank currencyId that does not correspond to a real currency', async () => {
      const { service, expensesRepo, currenciesService } = buildService();
      mockExistingExpense(expensesRepo);
      currenciesService.getById.mockResolvedValue(null);

      await expect(
        service.updateExpense(
          'exp-1',
          { currencyId: 'not-a-real-currency' } as any,
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(expensesRepo.save).not.toHaveBeenCalled();
    });

    it("creates an expense using the owner's own currency", async () => {
      const { service, usersService } = buildService();
      usersService.findById.mockResolvedValue({
        id: 'user-1',
        currencyId: 'eur',
        currency: { id: 'eur', symbol: '€' },
      });

      const saved = await service.createExpense(
        {
          description: 'Groceries',
          ownerId: 'user-1',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
        } as any,
        'user-1',
      );

      expect(saved.currencyId).toBe('eur');
    });

    it("falls back to the owner's own currency when currencyId is blank on create", async () => {
      const { service, usersService } = buildService();
      usersService.findById.mockResolvedValue({
        id: 'user-1',
        currencyId: 'eur',
        currency: { id: 'eur', symbol: '€' },
      });

      const saved = await service.createExpense(
        {
          description: 'Groceries',
          ownerId: 'user-1',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
          currencyId: '',
        } as any,
        'user-1',
      );

      expect(saved.currencyId).toBe('eur');
      expect(saved.currencyId).not.toBe('');
    });

    it("respects a valid, non-blank currencyId on create instead of forcing the owner's currency", async () => {
      const { service, usersService, currenciesService } = buildService();
      usersService.findById.mockResolvedValue({
        id: 'user-1',
        currencyId: 'eur',
        currency: { id: 'eur', symbol: '€' },
      });
      currenciesService.getById.mockResolvedValue({ id: 'usd', code: 'USD' });

      const saved = await service.createExpense(
        {
          description: 'Groceries',
          ownerId: 'user-1',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
          currencyId: 'usd',
        } as any,
        'user-1',
      );

      expect(saved.currencyId).toBe('usd');
    });

    it('rejects creating with a non-blank currencyId that does not correspond to a real currency', async () => {
      const { service, usersService, currenciesService } = buildService();
      usersService.findById.mockResolvedValue({
        id: 'user-1',
        currencyId: 'eur',
        currency: { id: 'eur', symbol: '€' },
      });
      currenciesService.getById.mockResolvedValue(null);

      await expect(
        service.createExpense(
          {
            description: 'Groceries',
            ownerId: 'user-1',
            categoryId: 'cat-food',
            amount: 20,
            date: '2026-09-01',
            currencyId: 'not-a-real-currency',
          } as any,
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // Security regression: createExpense used to spread the entire request
  // body (`...dto`) onto the new entity, including a client-supplied `id`.
  // Since TypeORM's save() issues an UPDATE (not an INSERT) for a primary
  // key that already exists, a client sending someone else's expense id
  // could silently overwrite that expense instead of creating a new one.
  describe('createExpense never trusts a client-supplied id', () => {
    it('always generates its own id, ignoring dto.id', async () => {
      const { service, expensesRepo } = buildService();

      await service.createExpense(
        {
          id: 'someone-elses-expense-id',
          description: 'Groceries',
          ownerId: 'user-1',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
        } as any,
        'user-1',
      );

      const created = expensesRepo.create.mock.calls[0][0];
      expect(created.id).not.toBe('someone-elses-expense-id');
      expect(typeof created.id).toBe('string');
      expect(created.id.length).toBeGreaterThan(0);
    });

    it('never assigns ownerId from the request body, only from the authenticated user', async () => {
      const { service, expensesRepo } = buildService();

      await service.createExpense(
        {
          description: 'Groceries',
          ownerId: 'someone-else',
          categoryId: 'cat-food',
          amount: 20,
          date: '2026-09-01',
        } as any,
        'user-1',
      );

      const created = expensesRepo.create.mock.calls[0][0];
      expect(created.ownerId).toBe('user-1');
    });
  });

  // Regression coverage for a second production incident on the same
  // endpoint: PATCH /expenses/:id generated
  // `UPDATE expenses SET owner_id = '1', amount = ?, date = ?, ...`
  // and failed expense_owner_fk. Root cause was the same class of defect
  // as the currency_id one above — updateExpense used to merge *every*
  // property present in the request body onto the loaded entity via
  // `Object.assign(expense, dto, ...)`, so a stray/incorrect `ownerId` in
  // the payload silently reassigned ownership instead of being ignored.
  // ownerId is no longer even part of UpdateExpenseRequestDto — see that
  // file — and updateExpense now applies each editable field individually.
  describe('partial update (regression: owner_id reassignment via request body)', () => {
    function mockExistingExpense(
      expensesRepo: any,
      overrides: Partial<Record<string, any>> = {},
    ) {
      const base = {
        id: 'exp-1',
        ownerId: 'real-owner-uuid',
        categoryId: 'cat-food',
        description: 'Original description',
        amount: 10,
        date: '2026-01-01',
        currencyId: 'eur',
        budgetId: null,
        walletId: 'wallet-1',
        isIncome: false,
        ...overrides,
      };
      expensesRepo.findOne.mockResolvedValue(base);
      return base;
    }

    it('updates only the date, leaving every other field (including owner_id) untouched', async () => {
      const { service, expensesRepo } = buildService();
      mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        { date: '2026-09-06' } as any,
        'real-owner-uuid',
      );

      expect(saved.date).toBe('2026-09-06');
      expect(saved.ownerId).toBe('real-owner-uuid');
      expect(saved.amount).toBe(10);
      expect(saved.description).toBe('Original description');
      expect(saved.categoryId).toBe('cat-food');
    });

    it('updates only the amount, leaving owner_id untouched', async () => {
      const { service, expensesRepo } = buildService();
      mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        { amount: 23 } as any,
        'real-owner-uuid',
      );

      expect(saved.amount).toBe(23);
      expect(saved.ownerId).toBe('real-owner-uuid');
      expect(saved.date).toBe('2026-01-01');
    });

    it('updates only the category, leaving owner_id untouched', async () => {
      const { service, expensesRepo, expenseCategoriesService } =
        buildService();
      mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        { categoryId: 'cat-transport' } as any,
        'real-owner-uuid',
      );

      expect(saved.categoryId).toBe('cat-transport');
      expect(saved.ownerId).toBe('real-owner-uuid');
      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).toHaveBeenCalledWith('cat-transport', 'real-owner-uuid');
    });

    it('updates only the description, leaving owner_id untouched', async () => {
      const { service, expensesRepo } = buildService();
      mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        { description: 'Renamed' } as any,
        'real-owner-uuid',
      );

      expect(saved.description).toBe('Renamed');
      expect(saved.ownerId).toBe('real-owner-uuid');
    });

    it('updates only the currency, leaving owner_id untouched', async () => {
      const { service, expensesRepo, currenciesService } = buildService();
      mockExistingExpense(expensesRepo);
      currenciesService.getById.mockResolvedValue({ id: 'usd', code: 'USD' });

      const saved = await service.updateExpense(
        'exp-1',
        { currencyId: 'usd' } as any,
        'real-owner-uuid',
      );

      expect(saved.currencyId).toBe('usd');
      expect(saved.ownerId).toBe('real-owner-uuid');
    });

    it('updates several editable fields together, still leaving owner_id untouched', async () => {
      const { service, expensesRepo } = buildService();
      mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        {
          amount: 23,
          date: '2026-09-06',
          description: 'Renamed',
          categoryId: 'cat-food',
        } as any,
        'real-owner-uuid',
      );

      expect(saved).toMatchObject({
        amount: 23,
        date: '2026-09-06',
        description: 'Renamed',
        ownerId: 'real-owner-uuid',
      });
    });

    it('never assigns ownerId to the entity even when the request body contains one', async () => {
      const { service, expensesRepo } = buildService();
      mockExistingExpense(expensesRepo);

      // Simulates the exact production payload shape: a client-supplied
      // ownerId sitting alongside legitimate editable fields.
      const saved = await service.updateExpense(
        'exp-1',
        { amount: 23, date: '2026-09-06', ownerId: '1' } as any,
        'real-owner-uuid',
      );

      expect(saved.ownerId).toBe('real-owner-uuid');
      expect(saved.ownerId).not.toBe('1');
      expect(saved.amount).toBe(23);
      expect(saved.date).toBe('2026-09-06');
    });

    it('does not turn an omitted field into null/empty — every untouched column keeps its original value', async () => {
      const { service, expensesRepo } = buildService();
      const original = mockExistingExpense(expensesRepo);

      const saved = await service.updateExpense(
        'exp-1',
        { date: '2026-09-06' } as any,
        'real-owner-uuid',
      );

      expect(saved.description).toBe(original.description);
      expect(saved.categoryId).toBe(original.categoryId);
      expect(saved.currencyId).toBe(original.currencyId);
      expect(saved.budgetId).toBe(original.budgetId);
      expect(saved.walletId).toBe(original.walletId);
    });

    it('never lets a normal expense update touch recurring configuration, even if the payload injects it', async () => {
      const { service, expensesRepo } = buildService();
      mockExistingExpense(expensesRepo, {
        isRecurrent: true,
        recurringTransactionId: 'rt-1',
      });

      // UpdateExpenseRequestDto has no isRecurrent/recurringTransactionId
      // field at all, but this simulates a raw/malicious body containing
      // them anyway — updateExpense's explicit whitelist has nothing that
      // reads either key, so they must pass through untouched.
      const saved = await service.updateExpense(
        'exp-1',
        {
          description: 'renamed',
          isRecurrent: false,
          recurringTransactionId: 'someone-elses-rt',
        } as any,
        'real-owner-uuid',
      );

      expect(saved.isRecurrent).toBe(true);
      expect(saved.recurringTransactionId).toBe('rt-1');
      expect(saved.description).toBe('renamed');
    });

    it('only scopes/loads the expense for the authenticated owner — existing ownership rules are unaffected by this fix', async () => {
      const { service, expensesRepo } = buildService();
      expensesRepo.findOne.mockResolvedValue(null);

      await expect(
        service.updateExpense(
          'exp-1',
          { date: '2026-09-06' } as any,
          'someone-elses-id',
        ),
      ).rejects.toThrow('Expense not found');

      expect(expensesRepo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'exp-1', ownerId: 'someone-elses-id' },
        }),
      );
    });
  });

  // Group expenses are edited through updateExpenseFields: it used to spread
  // the fields into repo.update, so a blank category reached the NOT NULL
  // category_id foreign key and surfaced as a 500.
  describe('updateExpenseFields', () => {
    const stored = () => ({
      id: 'exp-1',
      ownerId: 'user-1',
      categoryId: 'cat-1',
      amount: 10,
      date: '2026-09-01',
      description: 'dinner',
      groupId: 'group-1',
    });

    it.each([
      ['empty', ''],
      ['null', null],
    ])(
      'keeps the current category when categoryId is %s',
      async (_, categoryId) => {
        const { service, expensesRepo } = buildService();
        expensesRepo.findOne.mockResolvedValue(stored());

        await service.updateExpenseFields('exp-1', {
          categoryId: categoryId as any,
          amount: 25,
        });

        const saved = expensesRepo.save.mock.calls[0][0];
        expect(saved.categoryId).toBe('cat-1');
        expect(saved.amount).toBe(25);
      },
    );

    it('keeps the current amount, date and owner when they are blank', async () => {
      const { service, expensesRepo } = buildService();
      expensesRepo.findOne.mockResolvedValue(stored());

      await service.updateExpenseFields('exp-1', {
        amount: null as any,
        date: '',
        ownerId: '',
        description: '',
      });

      expect(expensesRepo.save.mock.calls[0][0]).toMatchObject({
        amount: 10,
        date: '2026-09-01',
        ownerId: 'user-1',
        description: '',
      });
    });

    it('applies the given fields and nothing else', async () => {
      const { service, expensesRepo } = buildService();
      expensesRepo.findOne.mockResolvedValue(stored());

      await service.updateExpenseFields('exp-1', {
        categoryId: 'cat-2',
        date: '2026-09-02',
        ownerId: 'user-2',
        groupId: 'other-group',
      } as any);

      const saved = expensesRepo.save.mock.calls[0][0];
      expect(saved).toMatchObject({
        categoryId: 'cat-2',
        date: '2026-09-02',
        ownerId: 'user-2',
        groupId: 'group-1',
      });
      expect(saved.updatedAt).toBeInstanceOf(Date);
    });

    it('throws NotFoundException when the expense does not exist', async () => {
      const { service, expensesRepo } = buildService();
      expensesRepo.findOne.mockResolvedValue(null);

      await expect(
        service.updateExpenseFields('missing', { amount: 1 }),
      ).rejects.toThrow(NotFoundException);
      expect(expensesRepo.save).not.toHaveBeenCalled();
    });
  });
});
