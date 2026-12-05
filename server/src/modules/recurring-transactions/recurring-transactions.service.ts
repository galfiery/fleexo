import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { RecurringTransaction } from './entities/recurring-transaction.entity';
import {
  CreateRecurringTransactionRequestDto,
  RecurringTransactionBase,
  UpdateRecurringTransactionRequestDto,
} from './dto/recurring-transaction.dto';
import { toRecurringTransactionBase } from './mappers/recurring-transaction.mapper';
import { Expense } from '../expenses/entities/expense.entity';
import { Group } from '../groups/entities/groups.entity';
import { GroupHasUsersService } from '../group-has-users/group-has-users.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { SubscriptionPlan } from '../subscriptions/dto/subscription.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/dto/notification.dto';
import { CurrenciesService } from '../currencies/currencies.service';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service';
import { Wallet } from '../wallets/entities/wallet.entity';
import { assertOwnedWallet } from '../wallets/wallet-ownership';
import { Budget } from '../budgets/entities/budget.entity';
import { assertOwnedBudget } from '../budgets/budget-ownership';
import { isDuplicateKeyError } from '../../common/database-errors';

// Safety cap on how many missed occurrences a single lazy catch-up will
// backfill in one pass. Further occurrences are picked up on the next read
// (nextOccurrenceDate keeps advancing), so this never gets "stuck".
const MAX_CATCHUP_OCCURRENCES = 366;

const toDateStr = (value: Date | string): string =>
  new Date(value).toISOString().slice(0, 10);

const atUtcNoon = (dateStr: string): Date =>
  new Date(`${dateStr}T12:00:00.000Z`);

const daysInMonth = (year: number, monthIndex0: number): number =>
  new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();

const addUtcDays = (dateStr: string, days: number): string => {
  const d = atUtcNoon(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return toDateStr(d);
};

// Advances to the same day-of-month as the recurrence's original start date,
// clamped to the target month's length (Jan 31 -> Feb 28/29 -> Mar 31 ...),
// mirroring BudgetsService's monthly renewal (Math.min(originalDay, daysInMonth)).
const addMonthClamped = (
  startDateStr: string,
  currentDateStr: string,
): string => {
  const anchorDay = atUtcNoon(startDateStr).getUTCDate();
  const current = atUtcNoon(currentDateStr);

  const totalMonth = current.getUTCFullYear() * 12 + current.getUTCMonth() + 1;
  const targetYear = Math.floor(totalMonth / 12);
  const targetMonthIndex0 = totalMonth % 12;

  const day = Math.min(anchorDay, daysInMonth(targetYear, targetMonthIndex0));
  return toDateStr(new Date(Date.UTC(targetYear, targetMonthIndex0, day, 12)));
};

function computeNextOccurrenceDate(
  currentDateStr: string,
  frequency: string,
  startDateStr: string,
): string {
  switch (frequency) {
    case 'daily':
      return addUtcDays(currentDateStr, 1);
    case 'weekly':
      return addUtcDays(currentDateStr, 7);
    case 'monthly':
      return addMonthClamped(startDateStr, currentDateStr);
    default:
      throw new Error(`Unsupported recurrence frequency: ${frequency}`);
  }
}

@Injectable()
export class RecurringTransactionsService {
  constructor(
    @InjectRepository(RecurringTransaction)
    private readonly recurringRepo: Repository<RecurringTransaction>,
    @InjectRepository(Expense)
    private readonly expensesRepo: Repository<Expense>,
    @InjectRepository(Group)
    private readonly groupsRepo: Repository<Group>,
    private readonly groupHasUsersService: GroupHasUsersService,
    private readonly subscriptionsService: SubscriptionsService,
    private readonly notificationsService: NotificationsService,
    private readonly currenciesService: CurrenciesService,
    private readonly expenseCategoriesService: ExpenseCategoriesService,
    @InjectRepository(Wallet)
    private readonly walletsRepo: Repository<Wallet>,
    @InjectRepository(Budget)
    private readonly budgetsRepo: Repository<Budget>,
  ) {}

  async create(
    ownerId: string,
    dto: CreateRecurringTransactionRequestDto,
  ): Promise<RecurringTransactionBase> {
    // recurring_transactions.currency_id is a required (NOT NULL) FK to
    // currencies.id, same as expenses.currency_id — see CurrenciesService.
    // resolveCurrencyId for the full explanation. No fallback is passed
    // here (this is a create), so a blank/invalid value is rejected
    // outright rather than defaulted.
    const currencyId = await this.currenciesService.resolveCurrencyId(
      dto.currencyId,
    );

    // Every occurrence copies these ids onto a real expense, so they're
    // held to the same rules as ExpensesService.createExpense: the category
    // must be the owner's (or a system one) and not locked, and wallet and
    // budget, when present, must belong to the owner.
    await this.expenseCategoriesService.assertCategoryUsable(
      dto.categoryId,
      ownerId,
    );
    if (dto.walletId) {
      await assertOwnedWallet(this.walletsRepo, dto.walletId, ownerId);
    }
    if (dto.budgetId) {
      await assertOwnedBudget(this.budgetsRepo, dto.budgetId, ownerId);
    }

    const template = this.recurringRepo.create({
      id: uuidv4(),
      ownerId,
      categoryId: dto.categoryId,
      description: dto.description,
      amount: dto.amount,
      isIncome: !!dto.isIncome,
      currencyId,
      walletId: dto.walletId,
      groupId: dto.groupId,
      budgetId: dto.budgetId,
      frequency: dto.frequency,
      startDate: atUtcNoon(dto.date),
      nextOccurrenceDate: atUtcNoon(dto.date),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Checked before saving: even a template that never generates anything
    // would block the group's deletion through recurring_group_fk.
    if (!(await this.isStillAuthorizedForGroup(template))) {
      throw new ForbiddenException(`You don't have access to this group`);
    }

    const saved = await this.recurringRepo.save(template);

    // Generate whatever is already due (e.g. the start date itself, if it's
    // today or in the past) immediately, so the user sees it right away
    // instead of waiting for the next lazy catch-up.
    await this.generateOccurrences(saved);

    return this.findOne(saved.id, ownerId);
  }

  async findAllByOwner(ownerId: string): Promise<RecurringTransactionBase[]> {
    const rows = await this.recurringRepo.find({
      where: { ownerId },
      relations: ['category'],
      order: { createdAt: 'DESC' },
    });

    return rows.map(toRecurringTransactionBase);
  }

  async findOne(
    id: string,
    ownerId: string,
  ): Promise<RecurringTransactionBase> {
    return toRecurringTransactionBase(await this.findOneOrFail(id, ownerId));
  }

  async update(
    id: string,
    ownerId: string,
    dto: UpdateRecurringTransactionRequestDto,
  ): Promise<RecurringTransactionBase> {
    const row = await this.findOneOrFail(id, ownerId);

    // A blank currencyId (`undefined`/`''`/whitespace-only) is a no-op —
    // that's what keeps an update that isn't changing the currency from
    // clearing it. A non-blank value still needs to resolve to a real
    // currency, same as create(), via the same centralized validation (no
    // fallback passed — resolveCurrencyId only runs, and can only throw,
    // when dto.currencyId is actually truthy).
    const currencyId = dto.currencyId
      ? await this.currenciesService.resolveCurrencyId(dto.currencyId)
      : undefined;

    // `date` (when provided) re-anchors both startDate and
    // nextOccurrenceDate to the same value, exactly like create() sets
    // them initially — this only changes what generateOccurrences produces
    // *from now on*; every already-generated Expense row is untouched
    // (they're independent rows, not derived live from this template).
    const reanchoredDate = dto.date ? atUtcNoon(dto.date) : undefined;

    // Same checks as create(), but only for ids that actually change, so
    // editing other fields of an existing template keeps working.
    if (dto.categoryId && dto.categoryId !== row.categoryId) {
      await this.expenseCategoriesService.assertCategoryUsable(
        dto.categoryId,
        ownerId,
      );
    }
    if (dto.walletId && dto.walletId !== row.walletId) {
      await assertOwnedWallet(this.walletsRepo, dto.walletId, ownerId);
    }
    if (dto.budgetId && dto.budgetId !== row.budgetId) {
      await assertOwnedBudget(this.budgetsRepo, dto.budgetId, ownerId);
    }

    const updated = this.recurringRepo.merge(row, {
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.categoryId && { categoryId: dto.categoryId }),
      ...(dto.amount !== undefined && { amount: dto.amount }),
      ...(currencyId && { currencyId }),
      ...(dto.walletId !== undefined && { walletId: dto.walletId }),
      ...(dto.budgetId !== undefined && { budgetId: dto.budgetId }),
      ...(dto.frequency && { frequency: dto.frequency }),
      ...(reanchoredDate && {
        startDate: reanchoredDate,
        nextOccurrenceDate: reanchoredDate,
      }),
      updatedAt: new Date(),
    });

    const saved = await this.recurringRepo.save(updated);
    return this.findOne(saved.id, ownerId);
  }

  // "Stop" is a soft-disable: the template row and every expense it has
  // already generated are kept (not deleted) — only future generation is
  // turned off. Calling it again on an already-stopped recurrence is a
  // safe no-op. Every expense already generated by this series has its
  // isRecurrent flag cleared immediately, so the whole series — daily,
  // weekly or monthly alike — stops being reported as recurring right
  // away rather than only once new data happens to be fetched.
  async stop(id: string, ownerId: string): Promise<void> {
    const row = await this.findOneOrFail(id, ownerId);
    if (!row.isActive) return;

    await this.recurringRepo.update(id, {
      isActive: false,
      updatedAt: new Date(),
    });

    await this.expensesRepo.update(
      { recurringTransactionId: id },
      { isRecurrent: false, updatedAt: new Date() },
    );
  }

  // The exact inverse of stop(): re-enables future generation and restores
  // isRecurrent on the expenses this template already generated (they're
  // still legitimately part of this now-active-again series — stop()
  // cleared that same flag on the same rows for the same reason, symmetry
  // is what keeps a card's "recurring" indicator honest either way).
  // Deliberately does not touch nextOccurrenceDate/startDate: leaving it
  // alone means the very next lazy catch-up (generateDueOccurrencesForUser,
  // already capped at MAX_CATCHUP_OCCURRENCES) backfills whatever was missed
  // while paused, the same way this app already catches up any other lapse
  // (e.g. the app not being opened for a while) — no separate backfill
  // policy is introduced here.
  async resume(id: string, ownerId: string): Promise<void> {
    const row = await this.findOneOrFail(id, ownerId);
    if (row.isActive) return;

    await this.recurringRepo.update(id, {
      isActive: true,
      updatedAt: new Date(),
    });

    await this.expensesRepo.update(
      { recurringTransactionId: id },
      { isRecurrent: true, updatedAt: new Date() },
    );
  }

  // Permanent removal of the template row itself — distinct from stop()
  // (pause), which deliberately keeps the row. expense_recurring_fk has no
  // ON DELETE clause (defaults to RESTRICT), so every expense this template
  // generated is detached first (recurring_transaction_id -> NULL,
  // isRecurrent -> false) — the same detachment stop() already does to
  // isRecurrent, just also clearing the FK column so the row can be
  // deleted without violating the constraint. This never touches amount,
  // date, description, category, etc. on those expenses: they remain
  // exactly as they were, just no longer linked to a series that no longer
  // exists. No schema change needed for this.
  async remove(id: string, ownerId: string): Promise<void> {
    const row = await this.findOneOrFail(id, ownerId);

    await this.expensesRepo.update(
      { recurringTransactionId: id },
      {
        recurringTransactionId: null,
        isRecurrent: false,
        updatedAt: new Date(),
      },
    );

    await this.recurringRepo.delete(row.id);
  }

  // Lazily catches up every recurring transaction for a user. Mirrors
  // BudgetsService.renewExpiredBudgets: no cron/scheduler — this runs inline
  // whenever the user's expenses are read (see ExpensesService.getExpenses).
  //
  // Deliberately fetches every *active* template, not just the ones whose
  // next_occurrence_date is already due: generateOccurrences() re-checks
  // Premium/group authorization before generating anything, and that check
  // must run every time this is called, not only once an occurrence
  // happens to be due. A monthly income template due on the 1st stayed
  // "Active" for weeks after a downgrade under the old due-only filter,
  // while a daily expense template got caught (and paused) the very next
  // day — same lapse, wildly different lag purely from frequency.
  //
  // The Premium check itself is resolved once here rather than inside the
  // loop: every template fetched above belongs to this same `ownerId`, so
  // calling subscriptionsService.getCurrentPlan(ownerId) once per template
  // was N identical DB round-trips for a user with N active templates —
  // this is what actually made checking every active template (instead of
  // only due ones) cheap enough to do on every expense-list read.
  async generateDueOccurrencesForUser(ownerId: string): Promise<void> {
    const active = await this.recurringRepo
      .createQueryBuilder('rt')
      .where('rt.owner_id = :ownerId', { ownerId })
      .andWhere('rt.is_active = 1')
      .getMany();

    if (!active.length) return;

    const plan = await this.subscriptionsService.getCurrentPlan(ownerId);
    const isPremium = plan === SubscriptionPlan.PREMIUM;

    for (const template of active) {
      await this.generateOccurrences(template, isPremium);
    }
  }

  private async findOneOrFail(
    id: string,
    ownerId: string,
  ): Promise<RecurringTransaction> {
    const row = await this.recurringRepo.findOne({
      where: { id },
      relations: ['category'],
    });

    if (!row) throw new NotFoundException('Recurring transaction not found');
    if (row.ownerId !== ownerId) {
      throw new ForbiddenException(
        `You don't have access to this recurring transaction`,
      );
    }

    return row;
  }

  // Group membership can end (e.g. "Leave Group") after a recurring
  // transaction was created for it. If that happens, the recurrence must
  // stop generating for that group instead of silently continuing.
  private async isStillAuthorizedForGroup(
    template: RecurringTransaction,
  ): Promise<boolean> {
    if (!template.groupId) return true;

    const group = await this.groupsRepo.findOne({
      where: { id: template.groupId },
    });
    if (!group) return false;
    if (group.ownerId === template.ownerId) return true;

    return this.groupHasUsersService.isUserInGroup(
      template.groupId,
      template.ownerId,
    );
  }

  // Recurring expenses/income are a Premium feature: a series must keep
  // renewing only for as long as its owner has an active Premium plan.
  // Checked fresh on every generation pass (never cached across calls), so
  // a lapsed subscription takes effect the next time this is called — no
  // cron/webhook needs to reach into this table directly.
  private async isStillAuthorizedByPremium(
    template: RecurringTransaction,
  ): Promise<boolean> {
    const plan = await this.subscriptionsService.getCurrentPlan(
      template.ownerId,
    );
    return plan === SubscriptionPlan.PREMIUM;
  }

  // `isPremium` lets a caller that already knows the owner's plan for this
  // pass (see generateDueOccurrencesForUser, which resolves it once for
  // every template it loops over — they all share the same owner) skip a
  // redundant getCurrentPlan() lookup here. Falls back to resolving it
  // itself when omitted (e.g. create()'s single-template call below).
  private async generateOccurrences(
    template: RecurringTransaction,
    isPremium?: boolean,
  ): Promise<void> {
    if (!template.isActive) return;

    const authorizedForGroup = await this.isStillAuthorizedForGroup(template);
    const authorizedByPremium =
      isPremium ?? (await this.isStillAuthorizedByPremium(template));

    if (!authorizedForGroup || !authorizedByPremium) {
      await this.recurringRepo.update(template.id, {
        isActive: false,
        updatedAt: new Date(),
      });

      // Only the Premium-lapse reason gets a notification — this method
      // only ever runs for templates the catch-up query found still
      // `is_active = 1`, so this fires exactly once per deactivation, not
      // on every subsequent (skipped) run.
      if (!authorizedByPremium) {
        await this.notificationsService.create(
          template.ownerId,
          NotificationType.RECURRING_DEACTIVATED_PREMIUM,
          { description: template.description ?? '' },
        );
      }

      return;
    }

    const todayStr = toDateStr(new Date());
    const startDateStr = toDateStr(template.startDate);

    let occurrenceDate = toDateStr(template.nextOccurrenceDate);
    const dates: string[] = [];
    let guard = 0;

    while (occurrenceDate <= todayStr && guard < MAX_CATCHUP_OCCURRENCES) {
      dates.push(occurrenceDate);
      occurrenceDate = computeNextOccurrenceDate(
        occurrenceDate,
        template.frequency,
        startDateStr,
      );
      guard++;
    }

    if (!dates.length) return;

    for (const date of dates) {
      try {
        await this.expensesRepo.insert({
          id: uuidv4(),
          description: template.description,
          categoryId: template.categoryId,
          amount: template.amount,
          isIncome: template.isIncome,
          ownerId: template.ownerId,
          currencyId: template.currencyId,
          date,
          groupId: template.groupId ?? undefined,
          budgetId: template.budgetId ?? undefined,
          walletId: template.walletId ?? undefined,
          isRecurrent: true,
          recurringTransactionId: template.id,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      } catch (err) {
        // Same occurrence already generated by a previous/concurrent run —
        // the (recurring_transaction_id, date) unique constraint is what
        // guarantees this is safe to just skip.
        if (!isDuplicateKeyError(err)) throw err;
      }
    }

    await this.recurringRepo.update(template.id, {
      nextOccurrenceDate: atUtcNoon(occurrenceDate),
      updatedAt: new Date(),
    });
  }
}
