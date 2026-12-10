import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { RecurringTransaction } from './entities/recurring-transaction.entity';
import { RecurringTransactionBase } from './dto/recurring-transaction.dto';
import type {
  CreateRecurringTransactionInput,
  UpdateRecurringTransactionInput,
} from '@fleexo/shared';
import { toRecurringTransactionBase } from './mappers/recurring-transaction.mapper';
import { Expense } from '../expenses/entities/expense.entity';
import { Group } from '../groups/entities/groups.entity';
import { GroupHasUsersService } from '../group-has-users/group-has-users.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { SubscriptionPlan } from '../subscriptions/dto/subscription.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/dto/notification.dto';
import { CurrenciesService } from '../currencies/currencies.service';
import { LinkedIdsService } from '../linked-ids/linked-ids.service';
import { isDuplicateKeyError } from '../../common/database-errors';
import { applyPatch } from '../../common/apply-patch';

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
    private readonly linkedIdsService: LinkedIdsService,
  ) {}

  async create(
    ownerId: string,
    dto: CreateRecurringTransactionInput,
  ): Promise<RecurringTransactionBase> {
    // No fallback on create: a blank or unknown currency is rejected.
    const currencyId = await this.currenciesService.resolveCurrencyId(
      dto.currencyId,
    );

    // Every occurrence copies these ids onto a real expense, so they're
    // held to the same rules as ExpensesService.createExpense.
    await this.linkedIdsService.assertOwned(dto, ownerId, {
      category: 'usable',
    });

    const template = this.recurringRepo.create({
      id: uuidv4(),
      ownerId,
      categoryId: dto.categoryId,
      description: dto.description,
      amount: dto.amount,
      isIncome: !!dto.isIncome,
      currencyId,
      // null ('none' in the body) is stored as NULL, like undefined.
      walletId: dto.walletId ?? undefined,
      groupId: dto.groupId ?? undefined,
      budgetId: dto.budgetId ?? undefined,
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
    dto: UpdateRecurringTransactionInput,
  ): Promise<RecurringTransactionBase> {
    const row = await this.findOneOrFail(id, ownerId);

    // A blank currencyId keeps the current one; any other value must
    // resolve to a real currency, as on create.
    const currencyId = dto.currencyId
      ? await this.currenciesService.resolveCurrencyId(dto.currencyId)
      : undefined;

    // A new date re-anchors the series from now on; expenses already
    // generated are independent rows and stay as they are.
    const reanchoredDate = dto.date ? atUtcNoon(dto.date) : undefined;

    await this.linkedIdsService.assertOwned(dto, ownerId, {
      category: 'usable',
      current: row,
    });

    applyPatch(row, dto, {
      description: 'value',
      categoryId: 'required',
      amount: 'required',
      frequency: 'required',
      walletId: 'optionalRef',
      budgetId: 'optionalRef',
    });
    if (currencyId) row.currencyId = currencyId;
    if (reanchoredDate) {
      row.startDate = reanchoredDate;
      row.nextOccurrenceDate = reanchoredDate;
    }
    row.updatedAt = new Date();

    const saved = await this.recurringRepo.save(row);
    return this.findOne(saved.id, ownerId);
  }

  // Soft-disable: keeps the template and its expenses, stops future
  // generation and clears isRecurrent on the series right away. Idempotent.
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

  // Inverse of stop(): restores isRecurrent on the series. The dates are
  // left alone, so the next lazy catch-up backfills what was missed while
  // paused (capped at MAX_CATCHUP_OCCURRENCES).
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

  // Deletes the template. expense_recurring_fk is RESTRICT, so the
  // generated expenses are detached first; their data is left untouched.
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

  // Lazy catch-up, run whenever the user's expenses are read (no cron).
  // Fetches every active template, not only due ones, so the Premium and
  // group checks in generateOccurrences pause a lapsed template right away
  // whatever its frequency. The plan is read once: every template has the
  // same owner.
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
