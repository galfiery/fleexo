import { ExpenseMapper } from './mappers/expense.mapper';
import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { Expense } from './entities/expense.entity';
import { ExpenseHasUsersService } from '../expense-has-users/expense-has-users.service';
import { UsersService } from '../users/users.service';
import { RecurringTransactionsService } from '../recurring-transactions/recurring-transactions.service';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service';
import { BudgetsService } from '../budgets/budgets.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/dto/notification.dto';
import { CurrenciesService } from '../currencies/currencies.service';
import { Wallet } from '../wallets/entities/wallet.entity';
import { assertOwnedWallet } from '../wallets/wallet-ownership';
import { Budget } from '../budgets/entities/budget.entity';
import { assertOwnedBudget } from '../budgets/budget-ownership';

import { CreateExpenseRequestDto } from './dto/create-expense.dto';
import { UpdateExpenseRequestDto } from './dto/update-expense.dto';
import { ExpenseBase, ExpenseDetail } from './dto/expense.dto';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly expensesRepo: Repository<Expense>,
    private readonly expenseHasUsersService: ExpenseHasUsersService,
    private readonly usersService: UsersService,
    private readonly recurringTransactionsService: RecurringTransactionsService,
    private readonly expenseCategoriesService: ExpenseCategoriesService,
    @Inject(forwardRef(() => BudgetsService))
    private readonly budgetsService: BudgetsService,
    private readonly notificationsService: NotificationsService,
    private readonly currenciesService: CurrenciesService,
    @InjectRepository(Wallet)
    private readonly walletsRepo: Repository<Wallet>,
    @InjectRepository(Budget)
    private readonly budgetsRepo: Repository<Budget>,
  ) {}

  async getExpenses(userId: string, walletId?: string): Promise<ExpenseBase[]> {
    // Lazy catch-up: same pattern as BudgetsService.renewExpiredBudgets —
    // no cron/scheduler, due recurring transactions are generated inline
    // whenever the user's expenses are read.
    await this.recurringTransactionsService.generateDueOccurrencesForUser(
      userId,
    );

    const expenses = await this.expensesRepo.find({
      where: {
        ownerId: userId,
        groupId: IsNull(),
        walletId,
      },
      relations: [
        'wallet',
        'category',
        'currency',
        'owner',
        'group',
        'recurringTransaction',
      ],
      order: { date: 'DESC', createdAt: 'DESC' },
    });

    return expenses.map((expense) => ExpenseMapper.toExpenseBase(expense));
  }

  async getExpenseById(
    expenseId: string,
    userId: string,
  ): Promise<ExpenseDetail> {
    const expense = await this.getExpenseOrFail(expenseId, userId, [
      'owner',
      'category',
      'recurringTransaction',
    ]);

    return ExpenseMapper.toExpenseDetail(expense);
  }

  async getExpensesByGroupId(groupId: string): Promise<Expense[]> {
    const expenses = await this.expensesRepo.find({
      where: { groupId },
      relations: ['category', 'owner', 'recurringTransaction'],
      order: { date: 'DESC', createdAt: 'DESC' },
    });

    return expenses;
  }

  async getAllExpensesByUser(userId: string): Promise<ExpenseBase[]> {
    await this.recurringTransactionsService.generateDueOccurrencesForUser(
      userId,
    );

    const expenses = await this.expensesRepo.find({
      where: { ownerId: userId },
      relations: [
        'wallet',
        'category',
        'currency',
        'owner',
        'group',
        'recurringTransaction',
      ],
      order: { date: 'DESC', createdAt: 'DESC' },
    });
    return expenses.map((expense) => ExpenseMapper.toExpenseBase(expense));
  }

  async clearBudgetIdOutsideDateRange(
    budgetId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    await this.expensesRepo
      .createQueryBuilder()
      .update()
      .set({ budgetId: () => 'NULL' })
      .where('budget_id = :budgetId', { budgetId })
      .andWhere('(date < :startDate OR date > :endDate)', {
        startDate,
        endDate,
      })
      .execute();
  }

  async findByBudget(
    budgetId: string,
    ownerId: string,
  ): Promise<ExpenseBase[]> {
    const expenses = await this.expensesRepo.find({
      where: {
        budgetId,
        ownerId,
      },
      relations: [
        'wallet',
        'category',
        'currency',
        'owner',
        'recurringTransaction',
      ],
      order: { date: 'DESC', createdAt: 'DESC' },
    });

    return expenses.map((expense) => ExpenseMapper.toExpenseBase(expense));
  }

  async clearBudgetId(budgetId: string): Promise<void> {
    await this.expensesRepo
      .createQueryBuilder()
      .update()
      .set({ budgetId: () => 'NULL' })
      .where('budget_id = :budgetId', { budgetId })
      .execute();
  }

  async getExpenseEntityById(expenseId: string): Promise<Expense> {
    return this.getExpenseOrFail(expenseId, undefined, ['owner', 'category']);
  }

  /**
   * `groupContext` is only passed for group expenses: the group and the
   * member who paid, both already validated by the caller. They're never read
   * from `dto`, which is the raw request body on POST /expenses.
   */
  async createExpense(
    dto: CreateExpenseRequestDto,
    userId: string,
    groupContext?: { groupId: string; payerId: string },
  ): Promise<Expense> {
    const owner = await this.usersService.findById(userId);
    if (!owner) {
      throw new UnauthorizedException('User not found');
    }

    await this.expenseCategoriesService.assertCategoryUsable(
      dto.categoryId,
      userId,
    );
    // Wallet and budget are optional, but when present they must belong to
    // the user: otherwise the expense would count towards someone else's
    // budget (and trigger their threshold warning) or pin their wallet
    // through expenses_wallet_fk so they can no longer delete it.
    if (dto.walletId) {
      await assertOwnedWallet(this.walletsRepo, dto.walletId, userId);
    }
    if (dto.budgetId) {
      await assertOwnedBudget(this.budgetsRepo, dto.budgetId, userId);
    }

    // A client-supplied currencyId is honored when it resolves to a real
    // currency; blank/omitted falls back to the owner's own currency (see
    // CurrenciesService.resolveCurrencyId — same rules updateExpense uses).
    const currencyId = await this.currenciesService.resolveCurrencyId(
      dto.currencyId,
      owner.currencyId,
    );

    // Built from an explicit allowlist, not `...dto` — a create request
    // must never be able to set `id` (or any other column not named here).
    // Spreading the raw body previously let a client send `id:
    // <someone-else's-expense-id>`; TypeORM's save() then issues an UPDATE
    // instead of an INSERT for a primary key that already exists, silently
    // hijacking/overwriting that row. `ownerId` and `groupId` never come
    // from the body for the same reason: only from the authenticated user,
    // or from the groupContext the caller has already validated.
    const expense = this.expensesRepo.create({
      id: uuidv4(),
      description: dto.description,
      ownerId: groupContext?.payerId ?? userId,
      categoryId: dto.categoryId,
      amount: dto.amount,
      isIncome: dto.isIncome,
      currencyId,
      date: dto.date,
      groupId: groupContext?.groupId,
      budgetId: dto.budgetId,
      walletId: dto.walletId,
      isRecurrent: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const saved = await this.expensesRepo.save(expense);

    if (saved.budgetId) {
      await this.budgetsService.checkThreshold(saved.budgetId);
    }
    if (!saved.groupId) {
      await this.checkMonthlyExpenseLimit(saved.ownerId, saved.date);
    }

    return saved;
  }

  async updateExpense(
    expenseId: string,
    dto: UpdateExpenseRequestDto,
    userId: string,
  ): Promise<Expense> {
    const expense = await this.getExpenseOrFail(expenseId, userId);

    // Only re-checked when the category is actually changing — editing any
    // other field of a transaction that already sits on a (now) locked
    // category must keep working; only *newly associating* one is blocked.
    if (dto.categoryId && dto.categoryId !== expense.categoryId) {
      await this.expenseCategoriesService.assertCategoryUsable(
        dto.categoryId,
        userId,
      );
    }
    // Same rule for wallet and budget: checked only when the expense is
    // being re-pointed at a different one, and `null` (detaching it) is
    // always allowed.
    if (dto.walletId && dto.walletId !== expense.walletId) {
      await assertOwnedWallet(this.walletsRepo, dto.walletId, userId);
    }
    if (dto.budgetId && dto.budgetId !== expense.budgetId) {
      await assertOwnedBudget(this.budgetsRepo, dto.budgetId, userId);
    }

    // currencyId is resolved through CurrenciesService.resolveCurrencyId
    // rather than assigned directly — expenses.currency_id is a required
    // (NOT NULL) FK to currencies.id, and the client can send it as
    // `''`/`null` before the logged-in user's own currency has finished
    // loading (see that method's own comment). This is what produced the
    // production ER_NO_REFERENCED_ROW_2 error on expense_currency_fk.
    if (dto.currencyId !== undefined) {
      expense.currencyId = await this.currenciesService.resolveCurrencyId(
        dto.currencyId,
        expense.currencyId,
      );
    }

    // Every other field is applied individually rather than via
    // `Object.assign(expense, dto, ...)` — that previously copied *every*
    // property present in the request body onto the loaded entity, which
    // is how a stray/incorrect `ownerId` in the payload could reassign
    // ownership and fail expense_owner_fk (the production
    // ER_NO_REFERENCED_ROW_2 incident on owner_id, mirroring the
    // currency_id one above: both were the same "trust the whole body"
    // defect, just surfacing on different columns). `ownerId` — along with
    // `id` and `groupId` — is not part of UpdateExpenseRequestDto at all
    // any more (see that DTO), so this loop has nothing to read even if a
    // client sends one; ownership can only ever come from the
    // authenticated user via getExpenseOrFail above.
    if (dto.description !== undefined) expense.description = dto.description;
    if (dto.amount !== undefined) expense.amount = dto.amount;
    if (dto.categoryId !== undefined) expense.categoryId = dto.categoryId;
    if (dto.date !== undefined) expense.date = dto.date;
    if (dto.budgetId !== undefined) expense.budgetId = dto.budgetId;
    if (dto.isIncome !== undefined) expense.isIncome = dto.isIncome;
    if (dto.walletId !== undefined) expense.walletId = dto.walletId;
    expense.updatedAt = new Date();

    const saved = await this.expensesRepo.save(expense);

    if (saved.budgetId) {
      await this.budgetsService.checkThreshold(saved.budgetId);
    }
    if (!saved.groupId) {
      await this.checkMonthlyExpenseLimit(saved.ownerId, saved.date);
    }

    return saved;
  }

  async getExpensesByCategory(categoryId: string): Promise<Expense[]> {
    return this.expensesRepo.find({ where: { categoryId } });
  }

  async updateExpenseFields(
    expenseId: string,
    fields: Partial<{
      amount: number;
      categoryId: string;
      description?: string;
      date: string;
      ownerId: string;
    }>,
  ): Promise<void> {
    await this.getExpenseOrFail(expenseId);

    await this.expensesRepo.update(expenseId, {
      ...fields,
      updatedAt: new Date(),
    });
  }

  async deleteExpense(
    expenseId: string,
    userId: string,
  ): Promise<{ id: string; status: string }> {
    const expense = await this.getExpenseOrFail(expenseId, userId);

    await this.expensesRepo.remove(expense);

    return { id: expenseId, status: 'deleted' };
  }

  async deleteExpenseEntity(expenseId: string): Promise<void> {
    const expense = await this.getExpenseOrFail(expenseId);
    await this.expensesRepo.remove(expense);
  }

  async deleteExpensesByGroupId(groupId: string): Promise<void> {
    const expenses = await this.getExpensesByGroupId(groupId);
    if (!expenses.length) return;

    for (const expense of expenses) {
      await this.expenseHasUsersService.deleteByExpenseId(expense.id);
    }

    await this.expensesRepo.remove(expenses);
  }

  async countExpensesByGroupIds(
    groupIds: string[],
  ): Promise<Map<string, number>> {
    if (!groupIds.length) return new Map();

    const rows = await this.expensesRepo
      .createQueryBuilder('e')
      .select('e.groupId', 'groupId')
      .addSelect('COUNT(*)', 'count')
      .where('e.groupId IN (:...groupIds)', { groupIds })
      .groupBy('e.groupId')
      .getRawMany<{ groupId: string; count: string }>();

    return new Map(rows.map((r) => [r.groupId, Number(r.count)]));
  }

  async sumExpensesByGroupIds(
    groupIds: string[],
  ): Promise<Map<string, number>> {
    if (!groupIds.length) return new Map();

    const rows = await this.expensesRepo
      .createQueryBuilder('e')
      .select('e.groupId', 'groupId')
      .addSelect('SUM(e.amount)', 'totalAmount')
      .where('e.groupId IN (:...groupIds)', { groupIds })
      .groupBy('e.groupId')
      .getRawMany<{ groupId: string; totalAmount: string }>();

    return new Map(rows.map((r) => [r.groupId, Number(r.totalAmount)]));
  }

  async getUserCreditByGroupIds(
    userId: string,
    groupIds: string[],
  ): Promise<Map<string, number>> {
    if (!groupIds.length) return new Map();

    const rows = await this.expensesRepo
      .createQueryBuilder('e')
      .leftJoin(
        'expense_has_users',
        'ehu',
        'ehu.expense_id = e.id AND ehu.user_id = :userId',
        { userId },
      )
      .select('e.groupId', 'groupId')
      .addSelect(
        `
        COALESCE(SUM(
          CASE WHEN e.owner_id = :userId THEN e.amount ELSE 0 END
        ), 0)
        -
        COALESCE(SUM(
          CASE 
            WHEN ehu.user_id = :userId THEN
              e.amount / (
                SELECT COUNT(*) FROM expense_has_users WHERE expense_id = e.id
              )
            ELSE 0
          END
        ), 0)
        `,
        'userCredit',
      )
      .where('e.groupId IN (:...groupIds)', { groupIds })
      .groupBy('e.groupId')
      .getRawMany<{ groupId: string; userCredit: string }>();

    return new Map(rows.map((r) => [r.groupId, Number(r.userCredit)]));
  }

  async getTotalExpendedByUserInGroups(
    userId: string,
    groupIds: string[],
  ): Promise<Map<string, number>> {
    if (!groupIds.length) return new Map();

    const rows = await this.expensesRepo
      .createQueryBuilder('e')
      .innerJoin(
        'expense_has_users',
        'ehu',
        'ehu.expense_id = e.id AND ehu.user_id = :userId',
        { userId },
      )
      .select('e.groupId', 'groupId')
      .addSelect(
        `
            COALESCE(SUM(
                e.amount / (
                    SELECT COUNT(*) FROM expense_has_users WHERE expense_id = e.id
                )
            ), 0)
            `,
        'totalExpended',
      )
      .where('e.groupId IN (:...groupIds)', { groupIds })
      .groupBy('e.groupId')
      .getRawMany<{ groupId: string; totalExpended: string }>();

    return new Map(rows.map((r) => [r.groupId, Number(r.totalExpended)]));
  }

  /**
   * Fires MONTHLY_EXPENSE_LIMIT_EXCEEDED the moment a user's current-month
   * expense total overtakes last month's — only when the just-written
   * expense actually falls in the current calendar month, since that's the
   * only case where this write could have caused the crossing. Idempotent
   * per calendar month via NotificationsService.existsSince, the same way
   * BudgetsService.maybeRenewBudget avoids redoing work it already did.
   */
  private async checkMonthlyExpenseLimit(
    ownerId: string,
    expenseDate: string,
  ): Promise<void> {
    const date = new Date(expenseDate);
    const now = new Date();
    if (
      date.getUTCFullYear() !== now.getUTCFullYear() ||
      date.getUTCMonth() !== now.getUTCMonth()
    ) {
      return;
    }

    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const alreadyNotified = await this.notificationsService.existsSince(
      ownerId,
      NotificationType.MONTHLY_EXPENSE_LIMIT_EXCEEDED,
      monthStart,
    );
    if (alreadyNotified) return;

    const [currentTotal, previousTotal] = await Promise.all([
      this.sumExpensesForMonth(
        ownerId,
        now.getUTCFullYear(),
        now.getUTCMonth(),
      ),
      this.sumExpensesForMonth(
        ownerId,
        now.getUTCFullYear(),
        now.getUTCMonth() - 1,
      ),
    ]);

    if (currentTotal <= previousTotal) return;

    const owner = await this.usersService.findById(ownerId);
    const symbol = owner?.currency?.symbol ?? '';

    await this.notificationsService.create(
      ownerId,
      NotificationType.MONTHLY_EXPENSE_LIMIT_EXCEEDED,
      {
        current: `${symbol}${currentTotal.toFixed(2)}`,
        previous: `${symbol}${previousTotal.toFixed(2)}`,
      },
    );
  }

  /** month is 0-indexed (JS Date convention) and may be negative — passing
   * -1 for January correctly rolls back into December of the prior year. */
  private async sumExpensesForMonth(
    ownerId: string,
    year: number,
    month: number,
  ): Promise<number> {
    const start = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(year, month + 1, 0))
      .toISOString()
      .slice(0, 10);

    const row = await this.expensesRepo
      .createQueryBuilder('e')
      .select('COALESCE(SUM(e.amount), 0)', 'total')
      .where('e.owner_id = :ownerId', { ownerId })
      .andWhere('e.group_id IS NULL')
      .andWhere('(e.is_income = 0 OR e.is_income IS NULL)')
      .andWhere('e.date BETWEEN :start AND :end', { start, end })
      .getRawOne<{ total: string | null }>();

    return parseFloat(row?.total ?? '0');
  }

  private async getExpenseOrFail(
    expenseId: string,
    ownerId?: string,
    relations: string[] = [],
  ): Promise<Expense> {
    const where = ownerId ? { id: expenseId, ownerId } : { id: expenseId };

    const expense = await this.expensesRepo.findOne({
      where,
      relations,
    });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    return expense;
  }
}
