import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  EntityManager,
  EntityTarget,
  FindOptionsSelect,
  FindOptionsWhere,
  In,
  IsNull,
  Not,
  ObjectLiteral,
} from 'typeorm';
import { Budget } from '../budgets/entities/budget.entity';
import { ExpenseCategory } from '../expense-categories/entities/expense-category.entity';
import { ExpenseHasUsers } from '../expense-has-users/entities/expense-has-users.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { GroupHasUsers } from '../group-has-users/entities/group-has-users.entity';
import { GroupInvite } from '../group-invites/entities/group-invite.entity';
import { Group } from '../groups/entities/groups.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { RecurringTransaction } from '../recurring-transactions/entities/recurring-transaction.entity';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { WebhookEvent } from '../subscriptions/entities/webhook-event.entity';
import { User } from '../users/entities/users.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { EmailVerificationToken } from './entities/email-verification-token.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';

/**
 * Deletes an account and everything personal to it. Must run in a transaction.
 *
 * Shared groups survive: ownership moves to the earliest-joined member, and
 * the expenses the user paid or took part in are kept so nobody else's balance
 * changes. If any remain, the user row can't be removed (they reference it),
 * so it is stripped of all personal data and deactivated instead — JwtStrategy
 * then rejects its tokens. Otherwise the row is deleted.
 *
 * Hardly any foreign key cascades (see `Database changelogs`), so order matters.
 */
export async function deleteAccountData(
  manager: EntityManager,
  userId: string,
): Promise<void> {
  const user = await manager.findOne(User, { where: { id: userId } });
  if (!user) throw new NotFoundException('User not found');

  const abandonedGroupIds = await handOverOwnedGroups(manager, userId);
  await deleteRecurring(manager, userId, abandonedGroupIds);

  if (abandonedGroupIds.length) {
    await deleteExpenses(
      manager,
      await findIds(manager, Expense, { groupId: In(abandonedGroupIds) }),
    );
    await manager.delete(GroupHasUsers, { groupId: In(abandonedGroupIds) });
    await manager.delete(GroupInvite, { groupId: In(abandonedGroupIds) });
    await manager.delete(Group, { id: In(abandonedGroupIds) });
  }

  await deleteExpenses(
    manager,
    await findIds(manager, Expense, { ownerId: userId, groupId: IsNull() }),
  );
  await manager.delete(GroupHasUsers, { userId });
  // Links the user shared stop working; used ones keep no trace of them.
  await manager.delete(GroupInvite, { createdBy: userId });
  await manager.update(GroupInvite, { usedBy: userId }, { usedBy: null });

  await deleteBudgets(manager, userId);
  await deleteCategories(manager, userId);
  await deleteWallets(manager, userId);

  await manager.delete(Notification, { userId });
  await manager.delete(Subscription, { userId });
  await manager.delete(PasswordResetToken, { userId });
  await manager.delete(EmailVerificationToken, { email: user.email });
  await manager.update(WebhookEvent, { userId }, { userId: null });

  const stillReferenced =
    (await manager.exists(Expense, { where: { ownerId: userId } })) ||
    (await manager.exists(ExpenseHasUsers, { where: { userId } }));

  if (!stillReferenced) {
    await manager.delete(User, { id: userId });
    return;
  }

  await manager
    .createQueryBuilder()
    .update(User)
    .set({
      firstName: 'Deleted',
      lastName: 'user',
      alias: () => 'NULL',
      // Frees the real address for a new sign-up; .invalid never resolves.
      email: `deleted-${userId}@deleted.invalid`,
      password: () => 'NULL',
      googleId: null,
      appleId: null,
      appVersion: null,
      isActive: false,
      updatedAt: new Date(),
    })
    .where('id = :userId', { userId })
    .execute();
}

/** Returns the ids of the owned groups nobody else belongs to. */
async function handOverOwnedGroups(
  manager: EntityManager,
  userId: string,
): Promise<string[]> {
  const groups = await manager.find(Group, { where: { ownerId: userId } });
  const abandoned: string[] = [];

  for (const group of groups) {
    const successor = await manager.findOne(GroupHasUsers, {
      where: { groupId: group.id, userId: Not(userId) },
      order: { createdAt: 'ASC' },
    });

    if (!successor) {
      abandoned.push(group.id);
      continue;
    }

    await manager.update(
      Group,
      { id: group.id },
      { ownerId: successor.userId },
    );
    // An owner has no membership row (same as transferOwnershipToEarliestMember).
    await manager.delete(GroupHasUsers, {
      groupId: group.id,
      userId: successor.userId,
    });
  }

  return abandoned;
}

async function deleteRecurring(
  manager: EntityManager,
  userId: string,
  abandonedGroupIds: string[],
): Promise<void> {
  const ids = await findIds(manager, RecurringTransaction, [
    { ownerId: userId },
    ...(abandonedGroupIds.length ? [{ groupId: In(abandonedGroupIds) }] : []),
  ]);
  if (!ids.length) return;

  await manager.update(
    Expense,
    { recurringTransactionId: In(ids) },
    { recurringTransactionId: null, isRecurrent: false },
  );
  await manager.delete(RecurringTransaction, { id: In(ids) });
}

async function deleteExpenses(
  manager: EntityManager,
  ids: string[],
): Promise<void> {
  if (!ids.length) return;

  await manager.delete(ExpenseHasUsers, { expenseId: In(ids) });
  await manager.delete(Expense, { id: In(ids) });
}

async function deleteBudgets(
  manager: EntityManager,
  userId: string,
): Promise<void> {
  const ids = await findIds(manager, Budget, { ownerId: userId });
  if (!ids.length) return;

  await setNull(manager, Expense, 'budgetId', ids);
  await setNull(manager, RecurringTransaction, 'budgetId', ids);
  await manager.delete(Budget, { id: In(ids) });
}

async function deleteCategories(
  manager: EntityManager,
  userId: string,
): Promise<void> {
  const ids = await findIds(manager, ExpenseCategory, { ownerId: userId });
  if (!ids.length) return;

  // Kept group expenses may use these: move them to the system "none" one.
  for (const entity of [Expense, RecurringTransaction, Budget]) {
    if (!(await manager.exists(entity, { where: { categoryId: In(ids) } })))
      continue;

    const none = await manager.findOne(ExpenseCategory, {
      where: { code: 'NONE', ownerId: IsNull() },
    });
    if (!none)
      throw new InternalServerErrorException('System category NONE not found');

    await manager.update(
      entity,
      { categoryId: In(ids) },
      { categoryId: none.id },
    );
  }

  await manager.delete(ExpenseCategory, { id: In(ids) });
}

async function deleteWallets(
  manager: EntityManager,
  userId: string,
): Promise<void> {
  const ids = await findIds(manager, Wallet, { ownerId: userId });
  if (!ids.length) return;

  // Includes rows of other users that point at these wallets.
  for (const entity of [
    Expense,
    RecurringTransaction,
    Budget,
    ExpenseCategory,
  ]) {
    await setNull(manager, entity, 'walletId', ids);
  }
  await manager.delete(Wallet, { id: In(ids) });
}

async function findIds<T extends { id: string }>(
  manager: EntityManager,
  entity: EntityTarget<T>,
  where: FindOptionsWhere<T> | FindOptionsWhere<T>[],
): Promise<string[]> {
  const rows = await manager.find(entity, {
    where,
    select: { id: true } as FindOptionsSelect<T>,
  });
  return rows.map((row) => row.id);
}

async function setNull(
  manager: EntityManager,
  entity: EntityTarget<ObjectLiteral>,
  property: string,
  ids: string[],
): Promise<void> {
  await manager
    .createQueryBuilder()
    .update(entity)
    .set({ [property]: () => 'NULL' })
    .where({ [property]: In(ids) })
    .execute();
}
