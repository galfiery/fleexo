import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ObjectLiteral, Repository, SelectQueryBuilder } from 'typeorm';
import { Budget } from './entities/budget.entity';
import { BudgetBase, CreateBudgetDto, UpdateBudgetDto } from './dto/budget.dto';
import { toBudgetBase } from './mappers/budget.mapper';
import { v4 as uuidv4 } from 'uuid';
import { ExpensesService } from '../expenses/expenses.service';
import { ExpenseBase } from '../expenses/dto/expense.dto';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/dto/notification.dto';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service';
import { Wallet } from '../wallets/entities/wallet.entity';
import { assertOwnedWallet } from '../wallets/wallet-ownership';

const BUDGET_THRESHOLD_RATIO = 0.9;

// What a budget has spent: only the budget owner's own expenses count.
// Expenses are checked against the budget's owner when they're linked to
// it (see assertOwnedBudget), but filtering here as well keeps someone
// else's expense, such as a row linked before that check existed, from
// inflating the total or triggering the owner's threshold warning.
// Correlated with the outer query's `budget` alias.
const spentSubQuery = (
  subQuery: SelectQueryBuilder<ObjectLiteral>,
): SelectQueryBuilder<ObjectLiteral> =>
  subQuery
    .select('COALESCE(SUM(e.amount), 0)', 'spent')
    .from('expenses', 'e')
    .where('e.budget_id = budget.id')
    .andWhere('e.owner_id = budget.owner_id');

const computeDateRange = (
  frequency: string,
  dayOfMonth?: number,
): { startDate: Date; endDate: Date } => {
  if (frequency === 'weekly') {
    const now = new Date();
    const startDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        12,
        0,
        0,
      ),
    );
    const endDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 7,
        12,
        0,
        0,
      ),
    );
    return { startDate, endDate };
  }

  const day = dayOfMonth ?? 1;
  const now = new Date();
  const startDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), day, 12, 0, 0),
  );

  const endDate = new Date(
    Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth() + 1,
      0,
      12,
      0,
      0,
    ),
  );

  return { startDate, endDate };
};

@Injectable()
export class BudgetsService {
  constructor(
    @InjectRepository(Budget)
    private readonly budgetRepository: Repository<Budget>,
    @Inject(forwardRef(() => ExpensesService))
    private readonly expensesService: ExpensesService,
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
    private readonly expenseCategoriesService: ExpenseCategoriesService,
    @InjectRepository(Wallet)
    private readonly walletsRepo: Repository<Wallet>,
  ) {}

  async findAllByUserAndWallet(
    ownerId: string,
    walletId?: string,
  ): Promise<BudgetBase[]> {
    await this.renewExpiredBudgets(ownerId, walletId);

    const query = this.budgetRepository
      .createQueryBuilder('budget')
      .where('budget.owner_id = :ownerId', { ownerId });

    if (walletId) {
      query.andWhere('budget.wallet_id = :walletId', { walletId });
    }

    const { entities, raw } = await query
      .leftJoinAndSelect('budget.category', 'category')
      .leftJoinAndSelect('budget.wallet', 'wallet')
      .addSelect(spentSubQuery, 'spent')
      .orderBy('budget.created_at', 'DESC')
      .getRawAndEntities<{ spent: string | null }>();

    return entities.map((budget, i) =>
      toBudgetBase(budget, parseFloat(raw[i]?.spent ?? '0')),
    );
  }

  async findExpensesByBudget(
    budgetId: string,
    ownerId: string,
  ): Promise<ExpenseBase[]> {
    await this.findOneOrFail(budgetId, ownerId);
    return this.expensesService.findByBudget(budgetId, ownerId);
  }

  async create(ownerId: string, dto: CreateBudgetDto): Promise<boolean> {
    // The category must be the owner's (or a system one) and the wallet,
    // when present, must be the owner's: a budget is never a transaction,
    // so only ownership is checked here, not the Premium category lock.
    await this.expenseCategoriesService.assertCategoryOwned(
      dto.categoryId,
      ownerId,
    );
    if (dto.walletId) {
      await assertOwnedWallet(this.walletsRepo, dto.walletId, ownerId);
    }

    const { startDate, endDate } =
      dto.type === 'long'
        ? { startDate: new Date(dto.startDate), endDate: new Date(dto.endDate) }
        : computeDateRange(dto.frequency, dto.dayOfMonth);

    // Explicit allowlist, never `...dto`: an `id` in the body would make
    // save() UPDATE that existing budget — anyone's — and reassign its owner.
    const budget = this.budgetRepository.create({
      id: uuidv4(),
      title: dto.title,
      amount: dto.amount,
      frequency: dto.frequency,
      type: dto.type,
      walletId: dto.walletId,
      categoryId: dto.categoryId,
      dayOfWeek: dto.dayOfWeek,
      dayOfMonth: dto.dayOfMonth,
      ownerId,
      startDate,
      endDate,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await this.budgetRepository.save(budget);
    return true;
  }

  /**
   * Every editable field is assigned individually — no `Object.assign`/
   * `repository.merge(budget, { ...dto })` — so only what's explicitly
   * listed here can ever change, regardless of what UpdateBudgetDto's
   * shape is today or gains later. `ownerId`, `id` and `isActive` are
   * deliberately absent: ownership never changes through this endpoint,
   * and `isActive` only ever changes through pause()/resume() below.
   */
  async update(
    id: string,
    ownerId: string,
    dto: UpdateBudgetDto,
  ): Promise<BudgetBase> {
    const { budget } = await this.findOneOrFail(id, ownerId);

    // Same checks as create(), but only for ids that actually change, so
    // editing other fields of an existing budget keeps working.
    if (dto.categoryId && dto.categoryId !== budget.categoryId) {
      await this.expenseCategoriesService.assertCategoryOwned(
        dto.categoryId,
        ownerId,
      );
    }
    if (dto.walletId && dto.walletId !== budget.walletId) {
      await assertOwnedWallet(this.walletsRepo, dto.walletId, ownerId);
    }

    let newStartDate: Date;
    let newEndDate: Date;

    if (dto.type === 'long') {
      newStartDate = new Date(dto.startDate);
      newEndDate = new Date(dto.endDate);
    } else {
      const frequencyChanged =
        dto.frequency && dto.frequency !== budget.frequency;
      const dayChanged =
        dto.dayOfMonth != null && dto.dayOfMonth !== budget.dayOfMonth;

      if (frequencyChanged || dayChanged) {
        ({ startDate: newStartDate, endDate: newEndDate } = computeDateRange(
          dto.frequency ?? budget.frequency,
          dto.dayOfMonth,
        ));
      } else {
        newStartDate = new Date(budget.startDate);
        newEndDate = new Date(budget.endDate);
      }
    }

    const periodChanged =
      newStartDate.toISOString().slice(0, 10) !==
        new Date(budget.startDate).toISOString().slice(0, 10) ||
      newEndDate.toISOString().slice(0, 10) !==
        new Date(budget.endDate).toISOString().slice(0, 10);

    // A higher limit or a fresh period both invalidate a stale 90% warning
    // — reset it so checkThreshold can fire again if it's still crossed.
    const amountChanged =
      dto.amount != null && Number(dto.amount) !== Number(budget.amount);

    if (dto.title !== undefined) budget.title = dto.title;
    if (dto.amount !== undefined) budget.amount = dto.amount;
    if (dto.categoryId !== undefined) budget.categoryId = dto.categoryId;
    if (dto.walletId !== undefined) budget.walletId = dto.walletId;
    if (dto.type !== undefined) budget.type = dto.type;
    if (dto.frequency !== undefined) budget.frequency = dto.frequency;
    if (dto.dayOfWeek !== undefined) budget.dayOfWeek = dto.dayOfWeek;
    if (dto.dayOfMonth !== undefined) budget.dayOfMonth = dto.dayOfMonth;
    budget.startDate = newStartDate;
    budget.endDate = newEndDate;
    if (periodChanged || amountChanged) budget.thresholdNotified = false;
    budget.updatedAt = new Date();

    const saved = await this.budgetRepository.save(budget);

    if (periodChanged) {
      await this.expensesService.clearBudgetIdOutsideDateRange(
        id,
        newStartDate,
        newEndDate,
      );
    }

    const { budget: reloaded, spent } = await this.findOneOrFail(
      saved.id,
      ownerId,
    );
    return toBudgetBase(reloaded, spent);
  }

  // Pause / resume mirror RecurringTransactionsService.stop/resume exactly
  // — a paused budget is simply skipped by renewExpiredBudgets (see its
  // query below) and by checkThreshold, so it stops auto-renewing into a
  // new period and stops generating threshold warnings, without touching
  // its current period, its already-tracked spend, or any historical data.
  // Resuming just flips the flag back; the next list read's
  // renewExpiredBudgets call picks it up and renews it if its period has
  // since expired, the same lazy-catch-up pattern used everywhere else in
  // this app.
  async pause(id: string, ownerId: string): Promise<void> {
    const budget = await this.findActiveFlagOrFail(id, ownerId);
    if (!budget.isActive) return;

    await this.budgetRepository.update(id, {
      isActive: false,
      updatedAt: new Date(),
    });
  }

  async resume(id: string, ownerId: string): Promise<void> {
    const budget = await this.findActiveFlagOrFail(id, ownerId);
    if (budget.isActive) return;

    await this.budgetRepository.update(id, {
      isActive: true,
      updatedAt: new Date(),
    });
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const { budget } = await this.findOneOrFail(id, ownerId);
    await this.expensesService.clearBudgetId(id);
    await this.budgetRepository.remove(budget);
  }

  /**
   * Fires BUDGET_THRESHOLD_WARNING the first time a budget's spent amount
   * reaches 90% of its limit. Guarded by `thresholdNotified` so it only
   * ever fires once per budget period — a renewed budget is a brand new
   * row (see maybeRenewBudget) and so starts back at `thresholdNotified:
   * false`.
   */
  async checkThreshold(budgetId: string): Promise<void> {
    const budget = await this.budgetRepository.findOne({
      where: { id: budgetId },
    });
    if (!budget || budget.thresholdNotified) return;
    // Explicit `=== false` (not `!budget.isActive`): every real row has a
    // concrete boolean here post-migration (DEFAULT 1), this only guards
    // against a genuinely paused budget, never against the field being
    // merely falsy/unset.
    if (budget.isActive === false) return;

    const amount = Number(budget.amount);
    if (amount <= 0) return;

    const spent = await this.getSpent(budgetId, budget.ownerId);
    if (spent / amount < BUDGET_THRESHOLD_RATIO) return;

    const owner = await this.usersService.findById(budget.ownerId);
    const symbol = owner?.currency?.symbol ?? '';

    await this.notificationsService.create(
      budget.ownerId,
      NotificationType.BUDGET_THRESHOLD_WARNING,
      {
        budgetName: budget.title,
        percent: Math.floor((spent / amount) * 100).toString(),
        spent: `${symbol}${spent.toFixed(2)}`,
        limit: `${symbol}${amount.toFixed(2)}`,
      },
    );

    await this.budgetRepository.update(budgetId, { thresholdNotified: true });
  }

  // Same rule as spentSubQuery: only the budget owner's expenses count.
  private async getSpent(budgetId: string, ownerId: string): Promise<number> {
    const row = await this.budgetRepository.manager
      .createQueryBuilder()
      .select('COALESCE(SUM(e.amount), 0)', 'total')
      .from('expenses', 'e')
      .where('e.budget_id = :budgetId', { budgetId })
      .andWhere('e.owner_id = :ownerId', { ownerId })
      .getRawOne<{ total: string | null }>();

    return parseFloat(row?.total ?? '0');
  }

  private computeRenewalDates(budget: Budget): {
    startDate: Date;
    endDate: Date;
  } {
    const today = new Date();

    if (budget.frequency === 'monthly') {
      const originalDay = new Date(budget.startDate).getUTCDate();
      const daysInMonth = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0),
      ).getUTCDate();
      const day = Math.min(originalDay, daysInMonth);

      const startDate = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), day, 12, 0, 0),
      );
      const endDate = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0, 12, 0, 0),
      );
      return { startDate, endDate };
    }

    // weekly: advance from the expired end date in 7-day steps to reach the current period
    const originalEnd = new Date(budget.endDate);
    const expiredEndMs = Date.UTC(
      originalEnd.getUTCFullYear(),
      originalEnd.getUTCMonth(),
      originalEnd.getUTCDate(),
      12,
      0,
      0,
    );
    const todayMs = Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate(),
      12,
      0,
      0,
    );
    const msPerWeek = 7 * 24 * 60 * 60 * 1000;
    const periodsElapsed = Math.max(
      0,
      Math.floor((todayMs - expiredEndMs) / msPerWeek),
    );

    const newStartMs = expiredEndMs + periodsElapsed * msPerWeek;
    return {
      startDate: new Date(newStartMs),
      endDate: new Date(newStartMs + msPerWeek),
    };
  }

  private async maybeRenewBudget(budget: Budget): Promise<void> {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (new Date(budget.endDate).toISOString().slice(0, 10) >= todayStr) return;

    const alreadyRenewed = await this.budgetRepository
      .createQueryBuilder('b')
      .where('b.owner_id = :ownerId', { ownerId: budget.ownerId })
      .andWhere('b.wallet_id = :walletId', { walletId: budget.walletId })
      .andWhere('b.category_id = :categoryId', {
        categoryId: budget.categoryId,
      })
      .andWhere('b.title = :title', { title: budget.title })
      .andWhere('b.frequency = :frequency', { frequency: budget.frequency })
      .andWhere('b.start_date > :endDate', {
        endDate: new Date(budget.endDate).toISOString().slice(0, 10),
      })
      .getCount();

    if (alreadyRenewed > 0) return;

    const { startDate, endDate } = this.computeRenewalDates(budget);

    await this.budgetRepository.save(
      this.budgetRepository.create({
        id: uuidv4(),
        ownerId: budget.ownerId,
        walletId: budget.walletId,
        categoryId: budget.categoryId,
        title: budget.title,
        amount: budget.amount,
        frequency: budget.frequency,
        type: budget.type,
        dayOfMonth: budget.dayOfMonth,
        dayOfWeek: budget.dayOfWeek,
        startDate,
        endDate,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
  }

  private async renewExpiredBudgets(
    ownerId: string,
    walletId?: string,
  ): Promise<void> {
    const todayStr = new Date().toISOString().slice(0, 10);

    const query = this.budgetRepository
      .createQueryBuilder('budget')
      .where('budget.owner_id = :ownerId', { ownerId })
      .andWhere('budget.type = :type', { type: 'standard' })
      .andWhere('budget.end_date < :today', { today: todayStr })
      .andWhere('budget.is_active = 1');

    if (walletId) {
      query.andWhere('budget.wallet_id = :walletId', { walletId });
    }

    const expired = await query.getMany();
    await Promise.all(expired.map((b) => this.maybeRenewBudget(b)));
  }

  private async findOneOrFail(
    id: string,
    ownerId: string,
  ): Promise<{ budget: Budget; spent: number }> {
    const { entities, raw } = await this.budgetRepository
      .createQueryBuilder('budget')
      .leftJoinAndSelect('budget.category', 'category')
      .leftJoinAndSelect('budget.wallet', 'wallet')
      .addSelect(spentSubQuery, 'spent')
      .where('budget.id = :id', { id })
      .getRawAndEntities<{ spent: string | null }>();

    const budget = entities[0];

    if (!budget) {
      throw new NotFoundException(`Budget ${id} not found`);
    }
    if (budget.ownerId !== ownerId) {
      throw new ForbiddenException(`You don't have access to this budget`);
    }

    return { budget, spent: parseFloat(raw[0]?.spent ?? '0') };
  }

  /**
   * Ownership + isActive check for pause()/resume() — unlike findOneOrFail
   * above (needed everywhere a budget's full computed view, category/wallet
   * joins and "spent" subquery included, is actually used), pausing or
   * resuming only ever reads `isActive` before flipping it, so this skips
   * all of that and selects just the three columns it needs.
   */
  private async findActiveFlagOrFail(
    id: string,
    ownerId: string,
  ): Promise<Pick<Budget, 'id' | 'ownerId' | 'isActive'>> {
    const budget = await this.budgetRepository.findOne({
      where: { id },
      select: ['id', 'ownerId', 'isActive'],
    });

    if (!budget) {
      throw new NotFoundException(`Budget ${id} not found`);
    }
    if (budget.ownerId !== ownerId) {
      throw new ForbiddenException(`You don't have access to this budget`);
    }

    return budget;
  }
}
