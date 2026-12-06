import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { v4 as uuidv4 } from 'uuid';

import { isDuplicateKeyError } from '../../common/database-errors';

import { Group } from './entities/groups.entity';
import { GroupHasUsersService } from '../group-has-users/group-has-users.service';
import { UsersService } from '../users/users.service';
import { ExpensesService } from '../expenses/expenses.service';
import { ExpenseHasUsersService } from '../expense-has-users/expense-has-users.service';
import { LinkedIdsService } from '../linked-ids/linked-ids.service';

import { CreateGroupRequestDto } from './dto/create-group.dto';
import { UpdateGroupRequestDto } from './dto/update-group.dto';
import { GroupBase, GroupDetail } from './dto/group.dto';
import { UserBase } from '../users/dto/user.dto';
import { ExpenseGroupDetail } from '../expenses/dto/expense.dto';
import { resolveRecurringStatus } from '../expenses/mappers/expense.mapper';
import { UserMapper } from '../users/mappers/user.mapper';
import {
  CreateExpenseGroupRequestDto,
  UpdateExpenseGroupRequestDto,
} from '../expenses/dto/create-expense-group.dto';
import { Expense } from '../expenses/entities/expense.entity';
import { CurrenciesService } from '../currencies/currencies.service';
import { GroupMember, GroupOverview } from './dto/group-overview.dto';
import { AcceptGroupInviteResponseDto } from './dto/accept-group-invite.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/dto/notification.dto';
import {
  CreatedGroupInvite,
  GroupInvitesService,
} from '../group-invites/group-invites.service';

/** The group fields updateGroup writes, besides currency and members. */
type EditableGroupFields = {
  name?: string;
  description?: string | null;
  icon?: string;
  color?: string;
};

@Injectable()
export class GroupsService {
  private readonly logger = new Logger(GroupsService.name);

  constructor(
    @InjectRepository(Group)
    private readonly groupsRepo: Repository<Group>,
    private readonly groupUsersService: GroupHasUsersService,
    private readonly usersService: UsersService,
    private readonly expensesService: ExpensesService,
    private readonly expenseHasUsersService: ExpenseHasUsersService,
    private readonly currenciesService: CurrenciesService,
    private readonly notificationsService: NotificationsService,
    private readonly groupInvitesService: GroupInvitesService,
    private readonly dataSource: DataSource,
    private readonly linkedIdsService: LinkedIdsService,
  ) {}

  /** Best-effort display name for notification text — never the raw
   * email, since that's often what the recipient uses to identify the
   * actor themselves and reads oddly in a sentence. */
  private displayName(user: {
    firstName: string;
    alias?: string | null;
  }): string {
    return user.alias || user.firstName;
  }

  async createGroup(
    dto: CreateGroupRequestDto,
    ownerId: string,
  ): Promise<Omit<Group, 'owner'> & { owner: UserBase }> {
    const owner = await this.usersService.findById(ownerId);
    if (!owner) throw new NotFoundException('Owner not found');

    // Everyone else joins through an invite: nobody can be enrolled by id.
    this.assertOnlyAllowedUsers(dto.usersIds, [ownerId]);

    const group = this.groupsRepo.create({
      id: uuidv4(),
      name: dto.name,
      description: dto.description,
      icon: dto.icon,
      color: dto.color,
      currencyId: dto.currencyId,
      owner,
      ownerId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const saved = await this.groupsRepo.save(group);

    if (dto.usersIds?.length) {
      await this.groupUsersService.addUsersToGroup(saved, [owner]);
    }

    return { ...saved, owner: UserMapper.toUserBase(owner) };
  }

  async createExpenseGroup(
    groupId: string,
    dto: CreateExpenseGroupRequestDto,
    ownerId: string,
  ): Promise<boolean> {
    const group = await this.getGroupIfUserHasAccess(groupId, ownerId);
    await this.assertExpenseUsersAllowed(group, dto);

    const expense = await this.expensesService.createExpense(
      {
        description: dto.description,
        amount: dto.amount,
        date: dto.date,
        categoryId: dto.categoryId,
        ownerId: dto.ownerId || ownerId,
      },
      ownerId,
      { groupId: group.id, payerId: dto.ownerId || ownerId },
    );

    await this.expenseHasUsersService.addUsersToExpense(
      expense.id,
      dto.splitByUsersIds,
    );

    const actor = await this.usersService.findById(ownerId);
    const currency = await this.currenciesService.getById(group.currencyId);
    const members = await this.groupUsersService.getUsersByGroupId(groupId);
    const recipientIds = [group.ownerId, ...members.map((m) => m.id)].filter(
      (id) => id !== ownerId,
    );

    if (recipientIds.length && actor) {
      await this.notificationsService.createForUsers(
        recipientIds,
        NotificationType.GROUP_EXPENSE_ADDED,
        {
          actorName: this.displayName(actor),
          groupName: group.name,
          amount: `${currency?.symbol ?? ''}${Number(dto.amount).toFixed(2)}`,
        },
      );
    }

    return true;
  }

  async updateExpenseGroup(
    userId: string,
    dto: UpdateExpenseGroupRequestDto,
  ): Promise<boolean> {
    const expense = await this.expensesService.getExpenseEntityById(dto.id);
    if (!expense?.groupId) throw new NotFoundException('Expense not found');

    // Checked against the expense's own group: the route's :groupId can't
    // be used, since the mobile app sends the expense id there.
    const group = await this.getGroupIfUserHasAccess(expense.groupId, userId);
    const currentUsers = await this.expenseHasUsersService.getExpenseUsers(
      expense.id,
    );
    await this.assertExpenseUsersAllowed(group, dto, [
      expense.ownerId,
      ...currentUsers.map((u) => u.id),
    ]);

    // The category must be the acting member's own or a system one. The
    // edit form sends back the current category, which may belong to the
    // member who created the expense: LinkedIdsService only checks it
    // when it changes. Done before any write, so a rejected category leaves
    // the participants untouched too.
    await this.linkedIdsService.assertOwned(
      { categoryId: dto.categoryId },
      userId,
      { category: 'usable', current: expense },
    );

    await this.expenseHasUsersService.updateUsersForExpense(
      expense.id,
      dto.splitByUsersIds,
    );

    await this.expensesService.updateExpenseFields(expense.id, {
      amount: dto.amount,
      categoryId: dto.categoryId,
      description: dto.description,
      date: dto.date,
      ownerId: dto.ownerId || userId,
    });

    return true;
  }

  async deleteExpenseGroup(
    userId: string,
    groupId: string,
    expenseId: string,
  ): Promise<boolean> {
    const group = await this.getGroupIfUserHasAccess(groupId, userId);
    const expense = await this.expensesService.getExpenseEntityById(expenseId);

    if (expense.groupId !== groupId)
      throw new NotFoundException('Expense not found in this group');

    const actor = await this.usersService.findById(userId);
    const currency = await this.currenciesService.getById(group.currencyId);
    const members = await this.groupUsersService.getUsersByGroupId(groupId);
    const recipientIds = [group.ownerId, ...members.map((m) => m.id)].filter(
      (id) => id !== userId,
    );
    const amount = Number(expense.amount);

    await this.expenseHasUsersService.deleteByExpenseId(expenseId);

    await this.expensesService.deleteExpenseEntity(expenseId);

    if (recipientIds.length && actor) {
      await this.notificationsService.createForUsers(
        recipientIds,
        NotificationType.GROUP_EXPENSE_DELETED,
        {
          actorName: this.displayName(actor),
          groupName: group.name,
          amount: `${currency?.symbol ?? ''}${amount.toFixed(2)}`,
        },
      );
    }

    return true;
  }

  /**
   * A member leaves a group. This only removes the caller's own
   * group_has_users row — the group, its other members, and every
   * expense (including the ones the caller created) are left untouched,
   * so historical financial records stay attributed to the original user.
   *
   * When the caller is the owner, ownership is handed to the
   * earliest-joined member first (see transferOwnershipToEarliestMember)
   * so the group keeps exactly one owner. If there's no other member to
   * hand it to, leaving is rejected — the group would otherwise be left
   * with an owner who isn't actually associated with it anymore.
   */
  async leaveGroup(groupId: string, userId: string): Promise<boolean> {
    const group = await this.groupsRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');

    const leavingUser = await this.usersService.findById(userId);
    const actorName = leavingUser ? this.displayName(leavingUser) : '';

    if (group.ownerId === userId) {
      const transferred =
        await this.groupUsersService.transferOwnershipToEarliestMember(
          groupId,
          userId,
        );
      if (!transferred) {
        throw new ForbiddenException(
          'You are the only member of this group. Delete the group instead of leaving.',
        );
      }

      // Links shared by someone who is no longer in the group stop working.
      await this.groupInvitesService.revokeCreatedBy(groupId, userId);

      // transferOwnershipToEarliestMember already deleted both the
      // successor's and the outgoing owner's group_has_users rows, so
      // whatever's left in getUsersByGroupId is exactly "everyone
      // else" — the new owner gets a more specific notification below.
      const updatedGroup = await this.groupsRepo.findOne({
        where: { id: groupId },
      });
      if (updatedGroup) {
        await this.notificationsService.create(
          updatedGroup.ownerId,
          NotificationType.GROUP_OWNERSHIP_TRANSFERRED,
          { groupName: group.name },
        );

        const otherMembers =
          await this.groupUsersService.getUsersByGroupId(groupId);
        const otherRecipientIds = otherMembers
          .map((m) => m.id)
          .filter((id) => id !== updatedGroup.ownerId);

        if (otherRecipientIds.length) {
          await this.notificationsService.createForUsers(
            otherRecipientIds,
            NotificationType.GROUP_MEMBER_LEFT,
            { actorName, groupName: group.name },
          );
        }
      }

      return true;
    }

    const remainingMembers =
      await this.groupUsersService.getUsersByGroupId(groupId);
    await this.groupUsersService.removeMembership(groupId, userId);
    await this.groupInvitesService.revokeCreatedBy(groupId, userId);

    const recipientIds = [
      group.ownerId,
      ...remainingMembers.map((m) => m.id),
    ].filter((id) => id !== userId);
    if (recipientIds.length) {
      await this.notificationsService.createForUsers(
        recipientIds,
        NotificationType.GROUP_MEMBER_LEFT,
        { actorName, groupName: group.name },
      );
    }

    return true;
  }

  async getGroupsByUser(userId: string): Promise<Group[]> {
    return this.groupsRepo
      .createQueryBuilder('g')
      .leftJoinAndSelect('g.owner', 'owner')
      .leftJoinAndSelect('g.currency', 'currency')
      .leftJoin('group_has_users', 'ghu', 'ghu.groupId = g.id')
      .where('g.ownerId = :userId', { userId })
      .orWhere('ghu.userId = :userId', { userId })
      .orderBy('g.createdAt', 'DESC')
      .getMany();
  }

  async getGroupDetail(groupId: string, userId: string): Promise<GroupDetail> {
    const group = await this.getGroupIfUserHasAccess(groupId, userId);
    const members = await this.groupUsersService.getUsersByGroupId(groupId);

    return {
      id: group.id,
      name: group.name,
      description: group.description,
      owner: UserMapper.toUserBase(group.owner),
      currency: group.currency,
      icon: group.icon,
      color: group.color,
      members,
    };
  }

  async getGroupUsers(
    groupId: string,
    userId: string,
    includeOwner = true,
  ): Promise<UserBase[]> {
    await this.getGroupIfUserHasAccess(groupId, userId);

    // Recupera il gruppo
    const group = await this.groupsRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');

    const groupUsers = await this.groupUsersService.getUsersByGroupId(groupId);

    if (includeOwner) {
      const owner = await this.usersService.findById(group.ownerId);
      if (owner) groupUsers.push(UserMapper.toUserBase(owner));
    }

    return groupUsers;
  }

  private assertOnlyAllowedUsers(
    usersIds: unknown,
    allowedIds: string[],
  ): void {
    if (usersIds === undefined || usersIds === null) return;

    if (
      !Array.isArray(usersIds) ||
      usersIds.some(
        (id: unknown) => typeof id !== 'string' || !allowedIds.includes(id),
      )
    ) {
      throw new BadRequestException(
        'Users can only join a group through an invite',
      );
    }
  }

  /**
   * The fields the owner may change in updateGroup, besides currency and
   * members. A field left out (undefined) keeps its value; description may be
   * cleared with null, the others are required columns.
   */
  private pickEditableGroupFields(
    dto: UpdateGroupRequestDto,
  ): EditableGroupFields {
    const fields: EditableGroupFields = {};

    for (const key of ['name', 'icon', 'color'] as const) {
      const value: unknown = dto[key];
      if (value === undefined) continue;
      if (typeof value !== 'string') {
        throw new BadRequestException('Invalid group data');
      }
      fields[key] = value;
    }

    const description: unknown = dto.description;
    if (description !== undefined) {
      if (description !== null && typeof description !== 'string') {
        throw new BadRequestException('Invalid group data');
      }
      fields.description = description;
    }

    return fields;
  }

  async updateGroup(
    groupId: string,
    userId: string,
    dto: UpdateGroupRequestDto,
  ): Promise<string> {
    await this.getGroupOwnedOrFail(groupId, userId);

    // Only these fields are written: anything else in the body (id, ownerId,
    // createdAt, ...) is ignored, so the owner can't rewrite them.
    const groupData = this.pickEditableGroupFields(dto);
    const { usersIds, currencyId } = dto;
    if (typeof currencyId !== 'string' || !currencyId) {
      throw new BadRequestException('Invalid group data');
    }

    // Can only keep or remove current members; the app may send the owner
    // too, who isn't necessarily one. Checked before anything is written.
    let keptIds: string[] | undefined;
    let removedIds: string[] = [];
    if (usersIds) {
      const members = await this.groupUsersService.getUsersByGroupId(groupId);
      const memberIds = members.map((m) => m.id);
      this.assertOnlyAllowedUsers(usersIds, [...memberIds, userId]);
      keptIds = usersIds.filter((id) => memberIds.includes(id));
      removedIds = memberIds.filter((id) => !keptIds!.includes(id));
    }

    const currency = await this.currenciesService.getById(currencyId);
    if (!currency) throw new NotFoundException('Currency not found');

    await this.groupsRepo
      .createQueryBuilder()
      .update(Group)
      // The entity types description as optional, but the column is nullable
      // and null clears it: hence the cast.
      .set({
        ...groupData,
        currencyId: currencyId,
      } as QueryDeepPartialEntity<Group>)
      .where('id = :id', { id: groupId })
      .execute();

    if (keptIds) {
      const users = await this.usersService.findByIds(keptIds);
      await this.groupUsersService.updateUsersForGroup(groupId, users);
    }

    // A removed member must not get back in with a link they shared earlier.
    for (const removedId of removedIds) {
      await this.groupInvitesService.revokeCreatedBy(groupId, removedId);
    }

    return groupId;
  }

  async getGroupsOverview(userId: string): Promise<GroupBase[]> {
    const groups = await this.getGroupsByUser(userId);
    if (!groups.length) return [];

    const groupIds = groups.map((g) => g.id);

    const [membersMap, expensesCountMap, userCreditMap] = await Promise.all([
      this.groupUsersService.getUsersByGroupIds(groupIds),
      this.expensesService.countExpensesByGroupIds(groupIds),
      this.expensesService.getUserCreditByGroupIds(userId, groupIds),
    ]);

    return groups.map((group) => {
      const userCredit = userCreditMap.get(group.id) ?? 0;
      return {
        id: group.id,
        name: group.name,
        icon: group.icon,
        color: group.color,
        currency: group.currency,
        ownerId: group.ownerId,
        members: membersMap.get(group.id) ?? [],
        expenses: expensesCountMap.get(group.id) ?? 0,
        userCredit,
        type: userCredit >= 0 ? 'receive' : 'owe',
      };
    });
  }

  async getGroupOverview(
    userId: string,
    groupId: string,
  ): Promise<GroupOverview> {
    const groups = await this.getGroupsByUser(userId);
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new NotFoundException('Group not found');

    const [membersMap, totalExpensesMap, userCreditMap, userExpendedMap] =
      await Promise.all([
        this.groupUsersService.getUsersByGroupIds([groupId]),
        this.expensesService.sumExpensesByGroupIds([groupId]),
        this.expensesService.getUserCreditByGroupIds(userId, [groupId]),
        this.expensesService.getTotalExpendedByUserInGroups(userId, [groupId]),
      ]);

    const members = membersMap.get(groupId) ?? [];
    const totalExpenses = totalExpensesMap.get(groupId) ?? 0;
    const userBalance = userCreditMap.get(groupId) ?? 0;
    const totalExpended = userExpendedMap.get(groupId) ?? 0;

    const memberIds = members.map((m) => m.id);
    const memberCreditMaps = await Promise.all(
      memberIds.map((id) =>
        this.expensesService.getUserCreditByGroupIds(id, [groupId]),
      ),
    );

    const membersWithBalance: GroupMember[] = members.map((m, index) => ({
      id: m.id,
      firstName: m.firstName,
      lastName: m.lastName,
      alias: m.alias,
      email: m.email,
      balance: memberCreditMaps[index].get(groupId) ?? 0,
      currency: m.currency,
    }));

    return {
      totalExpenses,
      userBalance,
      totalExpended,
      members: membersWithBalance,
    };
  }

  async deleteGroup(groupId: string, ownerId: string): Promise<boolean> {
    const group = await this.getGroupOwnedOrFail(groupId, ownerId);
    const members = await this.groupUsersService.getUsersByGroupId(groupId);

    await this.expensesService.deleteExpensesByGroupId(groupId);
    await this.groupUsersService.deleteUsersByGroupId(groupId);
    await this.groupInvitesService.deleteByGroupId(groupId);
    await this.groupsRepo.delete(groupId);

    const recipientIds = members
      .map((m) => m.id)
      .filter((id) => id !== ownerId);
    if (recipientIds.length) {
      await this.notificationsService.createForUsers(
        recipientIds,
        NotificationType.GROUP_DELETED,
        { groupName: group.name },
      );
    }

    return true;
  }

  async getExpensesGroup(
    groupId: string,
    userId: string,
  ): Promise<ExpenseGroupDetail[]> {
    await this.getGroupIfUserHasAccess(groupId, userId);

    const expenses = await this.expensesService.getExpensesByGroupId(groupId);
    if (!expenses.length) return [];

    const result: ExpenseGroupDetail[] = [];

    for (const exp of expenses) {
      const groupUsers = await this.expenseHasUsersService.getExpenseUsers(
        exp.id,
      );
      result.push(this.mapExpenseToGroupDetail(exp, groupUsers));
    }

    return result;
  }

  async getGroupExpenseDetail(
    userId: string,
    groupId: string,
    expenseId: string,
  ): Promise<ExpenseGroupDetail> {
    await this.getGroupIfUserHasAccess(groupId, userId);

    const expense = await this.expensesService.getExpenseById(
      expenseId,
      userId,
    );
    if (!expense || expense.groupId !== groupId)
      throw new NotFoundException('Expense not found');

    const groupUsers = await this.groupUsersService.getUsersByGroupId(groupId);

    return {
      id: expense.id,
      description: expense.description,
      amount: Number(expense.amount),
      isIncome: expense.isIncome,
      date: expense.date,
      category: expense.category,
      owner: expense.owner,
      groupUsers,
      recurringStatus: expense.recurringStatus,
    };
  }

  /**
   * Creates a single-use invite link for the group. Any member can invite;
   * the token is returned once and only its hash is stored.
   */
  async createInvite(
    groupId: string,
    userId: string,
  ): Promise<CreatedGroupInvite> {
    await this.getGroupIfUserHasAccess(groupId, userId);
    return this.groupInvitesService.create(groupId, userId);
  }

  /** Owner only: every pending invite link of the group stops working. */
  async revokeInvites(
    groupId: string,
    userId: string,
  ): Promise<{ revoked: number }> {
    await this.getGroupOwnedOrFail(groupId, userId);
    const revoked = await this.groupInvitesService.revokeAllForGroup(groupId);
    return { revoked };
  }

  /**
   * Joins the group the invite belongs to. Unknown, expired, revoked and
   * already used tokens all get the same 404, so a token can't be probed.
   * Opening an invite to a group you're already in doesn't use it up.
   * Returns only the group id: the app just navigates to the group, and the
   * raw entity (owner id, timestamps) has no business in this response.
   */
  async acceptInvite(
    token: string,
    userId: string,
  ): Promise<AcceptGroupInviteResponseDto> {
    const invite = await this.groupInvitesService.findUsable(token);
    if (!invite) throw new NotFoundException('Invite not found or expired');

    const group = await this.groupsRepo.findOne({
      where: { id: invite.groupId },
    });
    if (!group) throw new NotFoundException('Invite not found or expired');

    const user = await this.usersService.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    if (group.ownerId === userId) return { id: group.id };
    if (await this.groupUsersService.isUserInGroup(group.id, userId))
      return { id: group.id };

    const existingMembers = await this.groupUsersService.getUsersByGroupId(
      group.id,
    );
    const recipientIds = [
      group.ownerId,
      ...existingMembers.map((m) => m.id),
    ].filter((id) => id !== userId);

    // One transaction: if adding the member fails, the invite is not used
    // up and the same link still works on retry.
    try {
      await this.dataSource.transaction(async (manager) => {
        const consumed = await this.groupInvitesService.consume(
          invite.id,
          manager,
        );
        if (!consumed)
          throw new NotFoundException('Invite not found or expired');

        await this.groupUsersService.addUsersToGroup(group, [user], manager);
      });
    } catch (err) {
      // A concurrent request (e.g. another invite link to the same group)
      // added the user first: the unique (group_id, user_id) index refused
      // this row and the rollback gave the invite back. They're in, and
      // that request already notified the group.
      if (isDuplicateKeyError(err)) return { id: group.id };
      throw err;
    }

    // Only after the commit, and best-effort: the user is already in the
    // group, so a failed notification must not fail the request.
    if (recipientIds.length) {
      try {
        await this.notificationsService.createForUsers(
          recipientIds,
          NotificationType.GROUP_MEMBER_JOINED,
          { actorName: this.displayName(user), groupName: group.name },
        );
      } catch (err) {
        this.logger.warn(
          `GROUP_MEMBER_JOINED notification failed for group ${group.id}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    return { id: group.id };
  }

  private async getGroupIfUserHasAccess(
    groupId: string,
    userId: string,
  ): Promise<Group> {
    const group = await this.groupsRepo.findOne({
      where: { id: groupId },
      relations: ['owner'],
    });
    if (!group) throw new NotFoundException('Group not found');

    if (group.ownerId === userId) return group;

    const isMember = await this.groupUsersService.isUserInGroup(
      groupId,
      userId,
    );
    if (!isMember) throw new ForbiddenException();

    return group;
  }

  /**
   * The payer and every participant must belong to the group. When editing,
   * users already on the expense stay valid (`alreadyOnExpense`): someone
   * may have left the group since, and their past expenses must remain
   * editable.
   */
  private async assertExpenseUsersAllowed(
    group: Group,
    dto: CreateExpenseGroupRequestDto,
    alreadyOnExpense: string[] = [],
  ): Promise<void> {
    const members = await this.groupUsersService.getUsersByGroupId(group.id);
    const allowed = new Set([
      group.ownerId,
      ...members.map((m) => m.id),
      ...alreadyOnExpense,
    ]);

    const requested = [...(dto.splitByUsersIds ?? [])];
    if (dto.ownerId) requested.push(dto.ownerId);

    if (requested.some((id) => !allowed.has(id))) {
      throw new BadRequestException(
        'Payer and participants must belong to the group',
      );
    }
  }

  private async getGroupOwnedOrFail(
    groupId: string,
    ownerId: string,
  ): Promise<Group> {
    const group = await this.groupsRepo.findOne({
      where: { id: groupId, ownerId },
      relations: ['currency'],
    });
    if (!group) throw new NotFoundException('Group not found or not owned');

    return group;
  }

  private mapExpenseToGroupDetail(
    expense: Expense,
    groupUsers: UserBase[],
  ): ExpenseGroupDetail {
    return {
      id: expense.id,
      description: expense.description,
      amount: Number(expense.amount),
      isIncome: expense.isIncome,
      date: expense.date,
      category: expense.category,
      owner: UserMapper.toUserBase(expense.owner),
      groupUsers,
      recurringStatus: resolveRecurringStatus(expense),
    };
  }
}
