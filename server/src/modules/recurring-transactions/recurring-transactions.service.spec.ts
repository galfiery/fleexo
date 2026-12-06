import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { RecurringTransactionsService } from './recurring-transactions.service';
import { LinkedIdsService } from '../linked-ids/linked-ids.service';
import { OwnershipService } from '../ownership/ownership.service';
import { GroupHasUsersService } from '../group-has-users/group-has-users.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CurrenciesService } from '../currencies/currencies.service';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service';
import { Expense } from '../expenses/entities/expense.entity';
import { Group } from '../groups/entities/groups.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { Budget } from '../budgets/entities/budget.entity';
import { createService } from '../../testing/create-service';
import { RecurringTransaction } from './entities/recurring-transaction.entity';

describe('RecurringTransactionsService', () => {
  function buildService() {
    const recurringRepo: any = {
      create: jest.fn((x: any) => x),
      save: jest.fn(async (x: any) => x),
      find: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn().mockResolvedValue(undefined),
      merge: jest.fn((row: any, patch: any) => ({ ...row, ...patch })),
    };

    const expensesRepo: any = {
      insert: jest.fn().mockResolvedValue(undefined),
      update: jest.fn().mockResolvedValue(undefined),
    };

    const groupsRepo: any = {
      findOne: jest.fn(),
    };

    const groupHasUsersService: any = {
      isUserInGroup: jest.fn(),
    };

    const subscriptionsService: any = {
      // Premium by default so the existing frequency/date-focused tests
      // don't have to know about subscription gating at all.
      getCurrentPlan: jest.fn().mockResolvedValue('PREMIUM'),
    };

    const notificationsService: any = {
      create: jest.fn().mockResolvedValue(undefined),
      createForUsers: jest.fn().mockResolvedValue(undefined),
    };
    // Defaults to "every currency id is valid" (matches every existing
    // test, which always passes currencyId: 'eur') so only the tests that
    // specifically exercise currency validation need to override this.
    // resolveCurrencyId mirrors the real CurrenciesService implementation
    // (delegating to this same mocked getById) — the service no longer
    // does this validation itself, so the mock has to actually do it.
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

    const expenseCategoriesService: any = {
      assertCategoryUsable: jest.fn().mockResolvedValue(undefined),
    };
    // Ownership lookups: every wallet/budget id belongs to the caller unless
    // a test says otherwise.
    const walletsRepo: any = { exists: jest.fn().mockResolvedValue(true) };
    const budgetsRepo: any = { exists: jest.fn().mockResolvedValue(true) };

    const ownershipService = createService(OwnershipService, [
      [Wallet, walletsRepo],
      [Budget, budgetsRepo],
    ]);
    const service = createService(RecurringTransactionsService, [
      [RecurringTransaction, recurringRepo],
      [Expense, expensesRepo],
      [Group, groupsRepo],
      [GroupHasUsersService, groupHasUsersService],
      [SubscriptionsService, subscriptionsService],
      [NotificationsService, notificationsService],
      [CurrenciesService, currenciesService],
      [
        LinkedIdsService,
        createService(LinkedIdsService, [
          [OwnershipService, ownershipService],
          [ExpenseCategoriesService, expenseCategoriesService],
        ]),
      ],
    ]);

    return {
      service,
      expenseCategoriesService,
      walletsRepo,
      budgetsRepo,
      recurringRepo,
      expensesRepo,
      groupsRepo,
      groupHasUsersService,
      subscriptionsService,
      notificationsService,
      currenciesService,
    };
  }

  function mockDueTemplates(recurringRepo: any, templates: any[]) {
    const qb = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(templates),
    };
    recurringRepo.createQueryBuilder = jest.fn().mockReturnValue(qb);
    return qb;
  }

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('create', () => {
    it('creates the template and immediately generates the first occurrence when the start date is today', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-01T10:00:00.000Z'));
      const { service, recurringRepo, expensesRepo } = buildService();

      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-02T12:00:00.000Z'),
        isActive: true,
        createdAt: new Date(),
      });

      const result = await service.create('user-1', {
        categoryId: 'cat-food',
        description: 'test',
        amount: 14,
        currencyId: 'eur',
        date: '2026-09-01',
        frequency: 'daily',
      });

      expect(expensesRepo.insert).toHaveBeenCalledTimes(1);
      expect(expensesRepo.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          date: '2026-09-01',
          amount: 14,
          categoryId: 'cat-food',
          isRecurrent: true,
          recurringTransactionId: expect.any(String),
        }),
      );
      // The template id used for the generated occurrence must be the id of
      // the template that was actually created (not some other id).
      expect(expensesRepo.insert.mock.calls[0][0].recurringTransactionId).toBe(
        recurringRepo.save.mock.calls[0][0].id,
      );
      expect(result.id).toBe('rt-1');
    });

    it('does not generate any occurrence yet when the start date is in the future', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-01T10:00:00.000Z'));
      const { service, recurringRepo, expensesRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-2',
        ownerId: 'user-1',
        frequency: 'daily',
        startDate: new Date('2026-09-10T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-10T12:00:00.000Z'),
        isActive: true,
        createdAt: new Date(),
        currencyId: 'eur',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
      });

      await service.create('user-1', {
        categoryId: 'cat-food',
        amount: 14,
        currencyId: 'eur',
        date: '2026-09-10',
        frequency: 'daily',
      });

      expect(expensesRepo.insert).not.toHaveBeenCalled();
    });
  });

  describe('generateDueOccurrencesForUser', () => {
    it('generates one expense per elapsed daily occurrence up to today, using the scheduled date (not today) for each', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-03T09:00:00.000Z'));
      const { service, recurringRepo, expensesRepo } = buildService();

      const template = {
        id: 'rt-3',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-01T12:00:00.000Z'),
        isActive: true,
      };
      mockDueTemplates(recurringRepo, [template]);

      await service.generateDueOccurrencesForUser('user-1');

      const insertedDates = expensesRepo.insert.mock.calls.map(
        (c: any) => c[0].date,
      );
      expect(insertedDates).toEqual(['2026-09-01', '2026-09-02', '2026-09-03']);
      expect(recurringRepo.update).toHaveBeenCalledWith(
        'rt-3',
        expect.objectContaining({ nextOccurrenceDate: expect.any(Date) }),
      );
    });

    it('is idempotent: a duplicate-key error for an already-generated occurrence is swallowed, not thrown', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-02T09:00:00.000Z'));
      const { service, recurringRepo, expensesRepo } = buildService();

      const template = {
        id: 'rt-4',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-02T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-02T12:00:00.000Z'),
        isActive: true,
      };
      mockDueTemplates(recurringRepo, [template]);
      expensesRepo.insert.mockRejectedValueOnce({ code: 'ER_DUP_ENTRY' });

      await expect(
        service.generateDueOccurrencesForUser('user-1'),
      ).resolves.not.toThrow();

      expect(expensesRepo.insert).toHaveBeenCalledTimes(1);
    });

    it('propagates a non-duplicate-key error instead of silently swallowing it', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-02T09:00:00.000Z'));
      const { service, recurringRepo, expensesRepo } = buildService();

      const template = {
        id: 'rt-5',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-02T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-02T12:00:00.000Z'),
        isActive: true,
      };
      mockDueTemplates(recurringRepo, [template]);
      expensesRepo.insert.mockRejectedValueOnce(new Error('connection lost'));

      await expect(
        service.generateDueOccurrencesForUser('user-1'),
      ).rejects.toThrow('connection lost');
    });

    it('clamps monthly occurrences to the target month length (Jan 31 -> Feb 29 on a leap year)', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2024-03-05T09:00:00.000Z'));
      const { service, recurringRepo, expensesRepo } = buildService();

      const template = {
        id: 'rt-6',
        ownerId: 'user-1',
        categoryId: 'cat-rent',
        amount: 500,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'monthly',
        startDate: new Date('2024-01-31T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2024-01-31T12:00:00.000Z'),
        isActive: true,
      };
      mockDueTemplates(recurringRepo, [template]);

      await service.generateDueOccurrencesForUser('user-1');

      const insertedDates = expensesRepo.insert.mock.calls.map(
        (c: any) => c[0].date,
      );
      expect(insertedDates).toEqual(['2024-01-31', '2024-02-29']);
    });

    it('generates weekly occurrences exactly 7 days apart', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-22T09:00:00.000Z'));
      const { service, recurringRepo, expensesRepo } = buildService();

      const template = {
        id: 'rt-7',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 30,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'weekly',
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-01T12:00:00.000Z'),
        isActive: true,
      };
      mockDueTemplates(recurringRepo, [template]);

      await service.generateDueOccurrencesForUser('user-1');

      const insertedDates = expensesRepo.insert.mock.calls.map(
        (c: any) => c[0].date,
      );
      expect(insertedDates).toEqual([
        '2026-09-01',
        '2026-09-08',
        '2026-09-15',
        '2026-09-22',
      ]);
    });

    it("deactivates and skips generation once the owner is no longer a member of the recurring transaction's group", async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-05T09:00:00.000Z'));
      const {
        service,
        recurringRepo,
        expensesRepo,
        groupsRepo,
        groupHasUsersService,
      } = buildService();

      const template = {
        id: 'rt-8',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-01T12:00:00.000Z'),
        isActive: true,
        groupId: 'group-1',
      };
      mockDueTemplates(recurringRepo, [template]);
      groupsRepo.findOne.mockResolvedValue({
        id: 'group-1',
        ownerId: 'someone-else',
      });
      groupHasUsersService.isUserInGroup.mockResolvedValue(false);

      await service.generateDueOccurrencesForUser('user-1');

      expect(expensesRepo.insert).not.toHaveBeenCalled();
      expect(recurringRepo.update).toHaveBeenCalledWith(
        'rt-8',
        expect.objectContaining({ isActive: false }),
      );
    });

    it('deactivates and skips generation once the owner is no longer Premium', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-05T09:00:00.000Z'));
      const { service, recurringRepo, expensesRepo, subscriptionsService } =
        buildService();

      const template = {
        id: 'rt-12',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-01T12:00:00.000Z'),
        isActive: true,
      };
      mockDueTemplates(recurringRepo, [template]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await service.generateDueOccurrencesForUser('user-1');

      expect(expensesRepo.insert).not.toHaveBeenCalled();
      expect(recurringRepo.update).toHaveBeenCalledWith(
        'rt-12',
        expect.objectContaining({ isActive: false }),
      );
    });

    it('deactivates a recurring income even when its next occurrence is not due yet, once the owner is no longer Premium', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-05T09:00:00.000Z'));
      const { service, recurringRepo, expensesRepo, subscriptionsService } =
        buildService();

      const template = {
        id: 'rt-14',
        ownerId: 'user-1',
        categoryId: 'cat-salary',
        amount: 2000,
        isIncome: true,
        currencyId: 'eur',
        frequency: 'monthly',
        startDate: new Date('2026-08-01T12:00:00.000Z'),
        // Not due for another three weeks — the old implementation only
        // ever looked at templates with next_occurrence_date <= today, so
        // this would have stayed "Active" until then despite the lapse.
        nextOccurrenceDate: new Date('2026-10-01T12:00:00.000Z'),
        isActive: true,
      };
      const qb = mockDueTemplates(recurringRepo, [template]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

      await service.generateDueOccurrencesForUser('user-1');

      // The fix itself: only is_active is filtered in SQL now, not
      // next_occurrence_date — otherwise this template would never even
      // reach generateOccurrences()'s authorization check in production.
      expect(qb.andWhere).toHaveBeenCalledTimes(1);
      expect(qb.andWhere).not.toHaveBeenCalledWith(
        expect.stringContaining('next_occurrence_date'),
        expect.anything(),
      );

      expect(expensesRepo.insert).not.toHaveBeenCalled();
      expect(recurringRepo.update).toHaveBeenCalledWith(
        'rt-14',
        expect.objectContaining({ isActive: false }),
      );
    });

    it('keeps generating once the owner is Premium again after a lapse (getCurrentPlan is checked fresh every run)', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-05T09:00:00.000Z'));
      const { service, recurringRepo, expensesRepo, subscriptionsService } =
        buildService();

      const template = {
        id: 'rt-13',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-05T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-05T12:00:00.000Z'),
        isActive: true,
      };
      mockDueTemplates(recurringRepo, [template]);
      subscriptionsService.getCurrentPlan.mockResolvedValue('PREMIUM');

      await service.generateDueOccurrencesForUser('user-1');

      expect(expensesRepo.insert).toHaveBeenCalledTimes(1);
      expect(recurringRepo.update).not.toHaveBeenCalledWith(
        'rt-13',
        expect.objectContaining({ isActive: false }),
      );
    });
  });

  describe('ownership', () => {
    it('throws NotFoundException when the recurring transaction does not exist', async () => {
      const { service, recurringRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne('missing', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it("throws ForbiddenException when another user tries to read/update someone else's recurring transaction", async () => {
      const { service, recurringRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-9',
        ownerId: 'owner-1',
        isActive: true,
      });

      await expect(service.findOne('rt-9', 'attacker-1')).rejects.toThrow(
        ForbiddenException,
      );
      await expect(
        service.update('rt-9', 'attacker-1', { amount: 999 }),
      ).rejects.toThrow(ForbiddenException);
      await expect(service.stop('rt-9', 'attacker-1')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('stop', () => {
    it('soft-disables the recurrence, clears isRecurrent on every expense it generated, and is idempotent on a second call', async () => {
      const { service, recurringRepo, expensesRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-10',
        ownerId: 'user-1',
        isActive: true,
      });

      await service.stop('rt-10', 'user-1');
      expect(recurringRepo.update).toHaveBeenCalledWith(
        'rt-10',
        expect.objectContaining({ isActive: false }),
      );
      expect(expensesRepo.update).toHaveBeenCalledWith(
        { recurringTransactionId: 'rt-10' },
        expect.objectContaining({ isRecurrent: false }),
      );

      recurringRepo.update.mockClear();
      expensesRepo.update.mockClear();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-10',
        ownerId: 'user-1',
        isActive: false,
      });

      await expect(service.stop('rt-10', 'user-1')).resolves.toBeUndefined();
      expect(recurringRepo.update).not.toHaveBeenCalled();
      expect(expensesRepo.update).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('changing the frequency does not require touching nextOccurrenceDate', async () => {
      const { service, recurringRepo } = buildService();
      const row = {
        id: 'rt-11',
        ownerId: 'user-1',
        frequency: 'daily',
        nextOccurrenceDate: new Date('2026-09-05T12:00:00.000Z'),
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        isActive: true,
        amount: 14,
        currencyId: 'eur',
        categoryId: 'cat-food',
        createdAt: new Date(),
      };
      recurringRepo.findOne.mockResolvedValue(row);

      const result = await service.update('rt-11', 'user-1', {
        frequency: 'weekly',
        amount: 20,
      });

      expect(recurringRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ frequency: 'weekly', amount: 20 }),
      );
      expect(result.nextOccurrenceDate).toBe('2026-09-05');
    });

    it('keeps NOT NULL fields on a blank value and detaches a blank wallet', async () => {
      const { service, recurringRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-12',
        ownerId: 'user-1',
        frequency: 'daily',
        nextOccurrenceDate: new Date('2026-09-05T12:00:00.000Z'),
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        isActive: true,
        amount: 14,
        currencyId: 'eur',
        categoryId: 'cat-food',
        walletId: 'wallet-1',
        createdAt: new Date(),
      });

      await service.update('rt-12', 'user-1', {
        categoryId: '',
        frequency: '' as any,
        walletId: '',
      });

      expect(recurringRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          categoryId: 'cat-food',
          frequency: 'daily',
          walletId: null,
        }),
      );
    });
  });

  describe('category, wallet and budget ownership', () => {
    const baseDto: any = {
      categoryId: 'cat-food',
      amount: 14,
      currencyId: 'eur',
      date: '2099-01-01',
      frequency: 'monthly',
    };
    const existingRow = {
      id: 'rt-1',
      ownerId: 'user-1',
      frequency: 'monthly',
      nextOccurrenceDate: new Date('2099-01-01T12:00:00.000Z'),
      startDate: new Date('2099-01-01T12:00:00.000Z'),
      isActive: true,
      amount: 14,
      currencyId: 'eur',
      categoryId: 'cat-food',
      walletId: 'wallet-1',
      budgetId: 'budget-1',
      createdAt: new Date(),
    };

    it('checks category, wallet and budget against the owner on create', async () => {
      const {
        service,
        recurringRepo,
        expenseCategoriesService,
        walletsRepo,
        budgetsRepo,
      } = buildService();
      recurringRepo.findOne.mockImplementation(async () => ({
        ...existingRow,
        ...recurringRepo.save.mock.calls[0]?.[0],
      }));

      await service.create('user-1', {
        ...baseDto,
        walletId: 'wallet-1',
        budgetId: 'budget-1',
      });

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).toHaveBeenCalledWith('cat-food', 'user-1');
      expect(walletsRepo.exists).toHaveBeenCalledWith({
        where: { id: 'wallet-1', ownerId: 'user-1' },
      });
      expect(budgetsRepo.exists).toHaveBeenCalledWith({
        where: { id: 'budget-1', ownerId: 'user-1' },
      });
    });

    it.each([
      ['category', { categoryId: 'victim-cat' }],
      ['wallet', { walletId: 'victim-wallet' }],
      ['budget', { budgetId: 'victim-budget' }],
    ])(
      "rejects someone else's %s on create without saving",
      async (_kind, ids) => {
        const {
          service,
          recurringRepo,
          expenseCategoriesService,
          walletsRepo,
          budgetsRepo,
        } = buildService();
        expenseCategoriesService.assertCategoryUsable.mockImplementation(
          async (id: string) => {
            if (id === 'victim-cat') throw new NotFoundException();
          },
        );
        walletsRepo.exists.mockResolvedValue(false);
        budgetsRepo.exists.mockResolvedValue(false);

        await expect(
          service.create('user-1', { ...baseDto, ...ids }),
        ).rejects.toThrow(NotFoundException);
        expect(recurringRepo.save).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['category', { categoryId: 'victim-cat' }],
      ['wallet', { walletId: 'victim-wallet' }],
      ['budget', { budgetId: 'victim-budget' }],
    ])(
      "rejects re-pointing a template at someone else's %s",
      async (_kind, ids) => {
        const {
          service,
          recurringRepo,
          expenseCategoriesService,
          walletsRepo,
          budgetsRepo,
        } = buildService();
        recurringRepo.findOne.mockResolvedValue({ ...existingRow });
        expenseCategoriesService.assertCategoryUsable.mockRejectedValue(
          new NotFoundException(),
        );
        walletsRepo.exists.mockResolvedValue(false);
        budgetsRepo.exists.mockResolvedValue(false);

        await expect(service.update('rt-1', 'user-1', ids)).rejects.toThrow(
          NotFoundException,
        );
        expect(recurringRepo.save).not.toHaveBeenCalled();
      },
    );

    it('does not re-check ids that are not changing', async () => {
      const {
        service,
        recurringRepo,
        expenseCategoriesService,
        walletsRepo,
        budgetsRepo,
      } = buildService();
      recurringRepo.findOne.mockResolvedValue({ ...existingRow });

      await service.update('rt-1', 'user-1', {
        categoryId: 'cat-food',
        walletId: 'wallet-1',
        budgetId: 'budget-1',
        amount: 20,
      });

      expect(
        expenseCategoriesService.assertCategoryUsable,
      ).not.toHaveBeenCalled();
      expect(walletsRepo.exists).not.toHaveBeenCalled();
      expect(budgetsRepo.exists).not.toHaveBeenCalled();
      expect(recurringRepo.save).toHaveBeenCalled();
    });
  });

  // Same bug class as the ExpensesService regression covered in
  // expenses.service.spec.ts: recurring_transactions.currency_id is also a
  // NOT NULL FK to currencies.id, and CreateRecurringTransactionRequestDto.
  // currencyId is populated from the same frontend `user?.currency?.id ||
  // ""` fallback as the expense forms (recurring transactions are created
  // via ExpenseForm/IncomeForm too, when a recurrence is selected).
  describe('currencyId validation', () => {
    it('rejects creating a recurring transaction with a blank currencyId', async () => {
      const { service, recurringRepo, currenciesService } = buildService();

      await expect(
        service.create('user-1', {
          categoryId: 'cat-food',
          amount: 14,
          currencyId: '',
          date: '2026-09-01',
          frequency: 'daily',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(currenciesService.getById).not.toHaveBeenCalled();
      expect(recurringRepo.save).not.toHaveBeenCalled();
    });

    it('rejects creating a recurring transaction with a currencyId that does not exist', async () => {
      const { service, recurringRepo, currenciesService } = buildService();
      currenciesService.getById.mockResolvedValue(null);

      await expect(
        service.create('user-1', {
          categoryId: 'cat-food',
          amount: 14,
          currencyId: 'not-a-real-currency',
          date: '2026-09-01',
          frequency: 'daily',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(recurringRepo.save).not.toHaveBeenCalled();
    });

    it('creates the recurring transaction when currencyId resolves to a real currency', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-09-01T10:00:00.000Z'));
      const { service, recurringRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'user-1',
        categoryId: 'cat-food',
        amount: 14,
        isIncome: false,
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-02T12:00:00.000Z'),
        isActive: true,
        createdAt: new Date(),
      });

      await service.create('user-1', {
        categoryId: 'cat-food',
        amount: 14,
        currencyId: 'eur',
        date: '2026-09-01',
        frequency: 'daily',
      });

      expect(recurringRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ currencyId: 'eur' }),
      );
    });

    it('leaves the currency untouched when updating without currencyId', async () => {
      const { service, recurringRepo, currenciesService } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'user-1',
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-02T12:00:00.000Z'),
        isActive: true,
        createdAt: new Date(),
      });

      await service.update('rt-1', 'user-1', { amount: 20 });

      expect(currenciesService.getById).not.toHaveBeenCalled();
      expect(recurringRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ currencyId: 'eur' }),
      );
    });

    it('rejects updating with a non-blank currencyId that does not exist, without clearing the existing one', async () => {
      const { service, recurringRepo, currenciesService } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'user-1',
        currencyId: 'eur',
        frequency: 'daily',
        startDate: new Date('2026-09-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-02T12:00:00.000Z'),
        isActive: true,
        createdAt: new Date(),
      });
      currenciesService.getById.mockResolvedValue(null);

      await expect(
        service.update('rt-1', 'user-1', { currencyId: 'not-a-real-currency' }),
      ).rejects.toThrow(BadRequestException);

      expect(recurringRepo.save).not.toHaveBeenCalled();
    });

    it('re-anchors both startDate and nextOccurrenceDate when date is provided, affecting only future generation', async () => {
      const { service, recurringRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'user-1',
        currencyId: 'eur',
        frequency: 'monthly',
        startDate: new Date('2026-01-01T12:00:00.000Z'),
        nextOccurrenceDate: new Date('2026-09-01T12:00:00.000Z'),
        isActive: true,
        createdAt: new Date(),
      });

      await service.update('rt-1', 'user-1', { date: '2026-09-15' });

      expect(recurringRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: new Date('2026-09-15T12:00:00.000Z'),
          nextOccurrenceDate: new Date('2026-09-15T12:00:00.000Z'),
        }),
      );
    });
  });

  // The centralized "Manage recurring" flows: resume (the inverse of the
  // already-covered stop/pause) and remove (permanent delete, distinct
  // from pause — the template row itself is gone, not just deactivated).
  describe('resume', () => {
    it('reactivates a paused recurrence and restores isRecurrent on its already-generated expenses', async () => {
      const { service, recurringRepo, expensesRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'user-1',
        isActive: false,
      });

      await service.resume('rt-1', 'user-1');

      expect(recurringRepo.update).toHaveBeenCalledWith(
        'rt-1',
        expect.objectContaining({ isActive: true }),
      );
      expect(expensesRepo.update).toHaveBeenCalledWith(
        { recurringTransactionId: 'rt-1' },
        expect.objectContaining({ isRecurrent: true }),
      );
    });

    it('is a no-op when the recurrence is already active', async () => {
      const { service, recurringRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'user-1',
        isActive: true,
      });

      await service.resume('rt-1', 'user-1');

      expect(recurringRepo.update).not.toHaveBeenCalled();
    });

    it("rejects resuming another user's recurrence", async () => {
      const { service, recurringRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'real-owner',
        isActive: false,
      });

      await expect(service.resume('rt-1', 'someone-else')).rejects.toThrow(
        ForbiddenException,
      );
      expect(recurringRepo.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('detaches every expense the template generated before deleting the template row', async () => {
      const { service, recurringRepo, expensesRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'user-1',
      });
      recurringRepo.delete = jest.fn().mockResolvedValue(undefined);

      await service.remove('rt-1', 'user-1');

      expect(expensesRepo.update).toHaveBeenCalledWith(
        { recurringTransactionId: 'rt-1' },
        expect.objectContaining({
          recurringTransactionId: null,
          isRecurrent: false,
        }),
      );
      expect(recurringRepo.delete).toHaveBeenCalledWith('rt-1');
    });

    it("rejects deleting another user's recurrence, and never touches the row", async () => {
      const { service, recurringRepo, expensesRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue({
        id: 'rt-1',
        ownerId: 'real-owner',
      });
      recurringRepo.delete = jest.fn().mockResolvedValue(undefined);

      await expect(service.remove('rt-1', 'someone-else')).rejects.toThrow(
        ForbiddenException,
      );
      expect(expensesRepo.update).not.toHaveBeenCalled();
      expect(recurringRepo.delete).not.toHaveBeenCalled();
    });

    it('rejects deleting a recurrence that does not exist', async () => {
      const { service, recurringRepo } = buildService();
      recurringRepo.findOne.mockResolvedValue(null);

      await expect(service.remove('missing', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create group access', () => {
    const dto: any = {
      categoryId: 'cat-food',
      amount: 14,
      currencyId: 'eur',
      groupId: 'group-1',
      date: '2999-01-01',
      frequency: 'monthly',
    };

    it.each([
      ['someone outside the group', { id: 'group-1', ownerId: 'someone-else' }],
      ['a group that does not exist', null],
    ])('rejects %s without saving', async (_label, group) => {
      const { service, recurringRepo, groupsRepo, groupHasUsersService } =
        buildService();
      groupsRepo.findOne.mockResolvedValue(group);
      groupHasUsersService.isUserInGroup.mockResolvedValue(false);

      await expect(service.create('user-1', dto)).rejects.toThrow(
        ForbiddenException,
      );
      expect(recurringRepo.save).not.toHaveBeenCalled();
    });

    it('lets a member create it', async () => {
      const { service, recurringRepo, groupsRepo, groupHasUsersService } =
        buildService();
      groupsRepo.findOne.mockResolvedValue({
        id: 'group-1',
        ownerId: 'someone-else',
      });
      groupHasUsersService.isUserInGroup.mockResolvedValue(true);
      recurringRepo.findOne.mockImplementation(
        async () => recurringRepo.save.mock.calls[0][0],
      );

      await service.create('user-1', dto);

      expect(recurringRepo.save).toHaveBeenCalled();
    });
  });
});
