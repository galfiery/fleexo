import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { GroupsService } from './groups.service';
import { NotificationType } from '../notifications/dto/notification.dto';
import { LinkedIdsService } from '../linked-ids/linked-ids.service';
import { DataSource } from 'typeorm';
import { GroupHasUsersService } from '../group-has-users/group-has-users.service';
import { UsersService } from '../users/users.service';
import { ExpensesService } from '../expenses/expenses.service';
import { ExpenseHasUsersService } from '../expense-has-users/expense-has-users.service';
import { CurrenciesService } from '../currencies/currencies.service';
import { NotificationsService } from '../notifications/notifications.service';
import { GroupInvitesService } from '../group-invites/group-invites.service';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service';
import { createService } from '../../testing/create-service';
import { Group } from './entities/groups.entity';

function buildService(overrides: { group?: any } = {}) {
  const group = overrides.group ?? {
    id: 'group-1',
    ownerId: 'owner-1',
    name: 'Trip',
    currencyId: 'eur',
  };

  const groupsRepo: any = {
    findOne: jest.fn().mockResolvedValue(group),
  };

  const groupUsersService: any = {
    removeMembership: jest.fn().mockResolvedValue(undefined),
    transferOwnershipToEarliestMember: jest.fn().mockResolvedValue(false),
    getUsersByGroupId: jest.fn().mockResolvedValue([]),
    isUserInGroup: jest.fn().mockResolvedValue(true),
  };

  const usersService: any = {
    findById: jest
      .fn()
      .mockResolvedValue({ id: 'member-1', firstName: 'Member', alias: null }),
  };
  const expensesService: any = {
    deleteExpensesByGroupId: jest.fn(),
    deleteExpenseEntity: jest.fn().mockResolvedValue(undefined),
    getExpenseEntityById: jest.fn(),
    createExpense: jest.fn().mockResolvedValue({ id: 'exp-1' }),
    updateExpenseFields: jest.fn().mockResolvedValue(undefined),
    getExpensesByGroupId: jest.fn().mockResolvedValue([]),
  };
  const expenseHasUsersService: any = {
    deleteByExpenseId: jest.fn().mockResolvedValue(undefined),
    getExpenseUsers: jest.fn().mockResolvedValue([]),
    addUsersToExpense: jest.fn().mockResolvedValue(undefined),
    updateUsersForExpense: jest.fn().mockResolvedValue(undefined),
  };
  const currenciesService: any = {
    getById: jest.fn().mockResolvedValue({ id: 'eur', symbol: '€' }),
  };
  const notificationsService: any = {
    create: jest.fn().mockResolvedValue(undefined),
    createForUsers: jest.fn().mockResolvedValue(undefined),
  };
  const groupInvitesService: any = {
    create: jest.fn().mockResolvedValue({
      token: 'token',
      expiresAt: new Date('2027-01-01'),
    }),
    findUsable: jest
      .fn()
      .mockResolvedValue({ id: 'invite-1', groupId: group.id }),
    consume: jest.fn().mockResolvedValue(true),
    revokeAllForGroup: jest.fn().mockResolvedValue(2),
    revokeCreatedBy: jest.fn().mockResolvedValue(0),
    deleteByGroupId: jest.fn().mockResolvedValue(undefined),
  };
  const manager: any = { tx: true };
  const dataSource: any = {
    transaction: jest.fn((work: (m: any) => Promise<unknown>) => work(manager)),
  };

  const expenseCategoriesService: any = {
    assertCategoryUsable: jest.fn().mockResolvedValue(undefined),
  };

  const service = createService(GroupsService, [
    [Group, groupsRepo],
    [GroupHasUsersService, groupUsersService],
    [UsersService, usersService],
    [ExpensesService, expensesService],
    [ExpenseHasUsersService, expenseHasUsersService],
    [CurrenciesService, currenciesService],
    [NotificationsService, notificationsService],
    [GroupInvitesService, groupInvitesService],
    [DataSource, dataSource],
    [
      LinkedIdsService,
      // Group expenses only link a category, so OwnershipService is unused.
      createService(LinkedIdsService, [
        [ExpenseCategoriesService, expenseCategoriesService],
      ]),
    ],
  ]);

  return {
    service,
    expenseCategoriesService,
    groupsRepo,
    groupUsersService,
    expensesService,
    expenseHasUsersService,
    currenciesService,
    notificationsService,
    groupInvitesService,
    dataSource,
    manager,
  };
}

describe('GroupsService.leaveGroup', () => {
  it('lets a regular member leave the group', async () => {
    const { service, groupUsersService } = buildService();

    await expect(service.leaveGroup('group-1', 'member-1')).resolves.toBe(true);
    expect(groupUsersService.removeMembership).toHaveBeenCalledWith(
      'group-1',
      'member-1',
    );
  });

  it('never touches expenses when a member leaves', async () => {
    const { service, expensesService, expenseHasUsersService } = buildService();

    await service.leaveGroup('group-1', 'member-1');

    expect(expensesService.deleteExpensesByGroupId).not.toHaveBeenCalled();
    expect(expensesService.deleteExpenseEntity).not.toHaveBeenCalled();
    expect(expenseHasUsersService.deleteByExpenseId).not.toHaveBeenCalled();
  });

  it("only removes the requesting user's own membership, never another member's", async () => {
    const { service, groupUsersService } = buildService();

    await service.leaveGroup('group-1', 'member-1');

    expect(groupUsersService.removeMembership).toHaveBeenCalledTimes(1);
    expect(groupUsersService.removeMembership).not.toHaveBeenCalledWith(
      'group-1',
      'some-other-member',
    );
  });

  it('rejects the group owner leaving their own group', async () => {
    const { service, groupUsersService } = buildService();

    await expect(service.leaveGroup('group-1', 'owner-1')).rejects.toThrow(
      ForbiddenException,
    );
    expect(groupUsersService.removeMembership).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the group does not exist', async () => {
    const { service, groupsRepo, groupUsersService } = buildService();
    groupsRepo.findOne.mockResolvedValue(null);

    await expect(
      service.leaveGroup('missing-group', 'member-1'),
    ).rejects.toThrow(NotFoundException);
    expect(groupUsersService.removeMembership).not.toHaveBeenCalled();
  });

  it('propagates a not-a-member error so a user cannot leave a group they never joined', async () => {
    const { service, groupUsersService } = buildService();
    groupUsersService.removeMembership.mockRejectedValue(
      new NotFoundException('You are not a member of this group'),
    );

    await expect(service.leaveGroup('group-1', 'stranger-1')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('handles a repeated leave request safely (idempotent — no crash, clear error)', async () => {
    const { service, groupUsersService } = buildService();

    await service.leaveGroup('group-1', 'member-1');

    groupUsersService.removeMembership.mockRejectedValue(
      new NotFoundException('You are not a member of this group'),
    );

    await expect(service.leaveGroup('group-1', 'member-1')).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe('GroupsService.deleteExpenseGroup', () => {
  it('notifies the other group members after the expense is deleted', async () => {
    const { service, expensesService, notificationsService } = buildService();
    expensesService.getExpenseEntityById.mockResolvedValue({
      id: 'exp-1',
      groupId: 'group-1',
      amount: 42,
    });

    await expect(
      service.deleteExpenseGroup('member-1', 'group-1', 'exp-1'),
    ).resolves.toBe(true);

    expect(expensesService.deleteExpenseEntity).toHaveBeenCalledWith('exp-1');
    expect(notificationsService.createForUsers).toHaveBeenCalledWith(
      ['owner-1'],
      NotificationType.GROUP_EXPENSE_DELETED,
      expect.objectContaining({ groupName: 'Trip', amount: '€42.00' }),
    );
  });

  it('excludes the deleting user from the recipient list', async () => {
    const {
      service,
      expensesService,
      groupUsersService,
      notificationsService,
    } = buildService();
    groupUsersService.getUsersByGroupId.mockResolvedValue([{ id: 'owner-1' }]);
    expensesService.getExpenseEntityById.mockResolvedValue({
      id: 'exp-1',
      groupId: 'group-1',
      amount: 10,
    });

    await service.deleteExpenseGroup('owner-1', 'group-1', 'exp-1');

    expect(notificationsService.createForUsers).not.toHaveBeenCalled();
  });

  it('rejects deleting an expense that belongs to a different group', async () => {
    const { service, expensesService, notificationsService } = buildService();
    expensesService.getExpenseEntityById.mockResolvedValue({
      id: 'exp-1',
      groupId: 'other-group',
      amount: 10,
    });

    await expect(
      service.deleteExpenseGroup('member-1', 'group-1', 'exp-1'),
    ).rejects.toThrow(NotFoundException);
    expect(expensesService.deleteExpenseEntity).not.toHaveBeenCalled();
    expect(notificationsService.createForUsers).not.toHaveBeenCalled();
  });
});

describe('GroupsService.getExpensesGroup', () => {
  it('rejects a user who is neither owner nor member', async () => {
    const { service, groupUsersService, expensesService } = buildService();
    groupUsersService.isUserInGroup.mockResolvedValue(false);

    await expect(
      service.getExpensesGroup('group-1', 'stranger-1'),
    ).rejects.toThrow(ForbiddenException);
    expect(expensesService.getExpensesByGroupId).not.toHaveBeenCalled();
  });

  it.each(['owner-1', 'member-1'])(
    'lets %s read the expenses',
    async (userId) => {
      const { service, groupUsersService, expensesService } = buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(userId === 'member-1');

      await expect(
        service.getExpensesGroup('group-1', userId),
      ).resolves.toEqual([]);
      expect(expensesService.getExpensesByGroupId).toHaveBeenCalledWith(
        'group-1',
      );
    },
  );
});

describe('GroupsService group expense writes', () => {
  const dto: any = {
    id: 'exp-1',
    amount: 10,
    description: 'Dinner',
    categoryId: 'cat-1',
    date: '2026-01-01',
    splitByUsersIds: ['member-1'],
  };

  it('rejects creation by a non-member', async () => {
    const { service, groupUsersService, expensesService } = buildService();
    groupUsersService.isUserInGroup.mockResolvedValue(false);

    await expect(
      service.createExpenseGroup('group-1', dto, 'stranger-1'),
    ).rejects.toThrow(ForbiddenException);
    expect(expensesService.createExpense).not.toHaveBeenCalled();
  });

  it.each(['owner-1', 'member-1'])(
    'lets %s create and update',
    async (userId) => {
      const { service, groupUsersService, expensesService } = buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(userId === 'member-1');
      groupUsersService.getUsersByGroupId.mockResolvedValue([
        { id: 'member-1' },
      ]);
      expensesService.getExpenseEntityById.mockResolvedValue({
        id: 'exp-1',
        groupId: 'group-1',
      });

      await expect(
        service.createExpenseGroup('group-1', dto, userId),
      ).resolves.toBe(true);
      await expect(service.updateExpenseGroup(userId, dto)).resolves.toBe(true);
      expect(expensesService.createExpense).toHaveBeenCalled();
      expect(expensesService.updateExpenseFields).toHaveBeenCalled();
    },
  );

  it('rejects update by a non-member, checking the group the expense belongs to', async () => {
    const {
      service,
      groupUsersService,
      expensesService,
      expenseHasUsersService,
    } = buildService();
    groupUsersService.isUserInGroup.mockResolvedValue(false);
    expensesService.getExpenseEntityById.mockResolvedValue({
      id: 'exp-1',
      groupId: 'group-1',
    });

    await expect(service.updateExpenseGroup('stranger-1', dto)).rejects.toThrow(
      ForbiddenException,
    );
    expect(groupUsersService.isUserInGroup).toHaveBeenCalledWith(
      'group-1',
      'stranger-1',
    );
    expect(expenseHasUsersService.updateUsersForExpense).not.toHaveBeenCalled();
    expect(expensesService.updateExpenseFields).not.toHaveBeenCalled();
  });

  it('rejects updating a personal expense through the group route', async () => {
    const { service, expensesService } = buildService();
    expensesService.getExpenseEntityById.mockResolvedValue({
      id: 'exp-1',
      groupId: null,
    });

    await expect(service.updateExpenseGroup('member-1', dto)).rejects.toThrow(
      NotFoundException,
    );
    expect(expensesService.updateExpenseFields).not.toHaveBeenCalled();
  });
});

describe('GroupsService group expense category', () => {
  const dto: any = {
    id: 'exp-1',
    amount: 10,
    categoryId: 'cat-creator',
    date: '2026-01-01',
    splitByUsersIds: ['member-1'],
  };

  function setup() {
    const mocks = buildService();
    mocks.groupUsersService.getUsersByGroupId.mockResolvedValue([
      { id: 'member-1' },
    ]);
    // Created by another member, with that member's own category.
    mocks.expensesService.getExpenseEntityById.mockResolvedValue({
      id: 'exp-1',
      groupId: 'group-1',
      ownerId: 'owner-1',
      categoryId: 'cat-creator',
    });
    return mocks;
  }

  it("keeps the creator's category when the editing member does not change it", async () => {
    const { service, expenseCategoriesService, expensesService } = setup();

    await expect(service.updateExpenseGroup('member-1', dto)).resolves.toBe(
      true,
    );
    expect(
      expenseCategoriesService.assertCategoryUsable,
    ).not.toHaveBeenCalled();
    expect(expensesService.updateExpenseFields).toHaveBeenCalled();
  });

  it('checks a new category against the editing member', async () => {
    const { service, expenseCategoriesService } = setup();

    await service.updateExpenseGroup('member-1', {
      ...dto,
      categoryId: 'cat-member',
    });

    expect(expenseCategoriesService.assertCategoryUsable).toHaveBeenCalledWith(
      'cat-member',
      'member-1',
    );
  });

  it("rejects someone else's category before writing anything", async () => {
    const {
      service,
      expenseCategoriesService,
      expensesService,
      expenseHasUsersService,
    } = setup();
    expenseCategoriesService.assertCategoryUsable.mockRejectedValue(
      new NotFoundException('Category not found'),
    );

    await expect(
      service.updateExpenseGroup('member-1', {
        ...dto,
        categoryId: 'victim-cat',
      }),
    ).rejects.toThrow(NotFoundException);
    expect(expenseHasUsersService.updateUsersForExpense).not.toHaveBeenCalled();
    expect(expensesService.updateExpenseFields).not.toHaveBeenCalled();
  });
});

describe('GroupsService group expense payer and participants', () => {
  const base: any = {
    id: 'exp-1',
    amount: 10,
    categoryId: 'cat-1',
    date: '2026-01-01',
    ownerId: 'member-1',
    splitByUsersIds: ['member-1', 'owner-1'],
  };

  function setup() {
    const mocks = buildService();
    mocks.groupUsersService.getUsersByGroupId.mockResolvedValue([
      { id: 'member-1' },
    ]);
    mocks.expensesService.getExpenseEntityById.mockResolvedValue({
      id: 'exp-1',
      groupId: 'group-1',
      ownerId: 'former-payer',
    });
    mocks.expenseHasUsersService.getExpenseUsers.mockResolvedValue([
      { id: 'former-participant' },
    ]);
    return mocks;
  }

  it.each([
    ['payer', { ownerId: 'stranger-1' }],
    ['participant', { splitByUsersIds: ['member-1', 'stranger-1'] }],
  ])('rejects an outside %s on create and update', async (_label, override) => {
    const { service, expensesService, expenseHasUsersService } = setup();
    const dto = { ...base, ...override };

    await expect(
      service.createExpenseGroup('group-1', dto, 'member-1'),
    ).rejects.toThrow(BadRequestException);
    await expect(service.updateExpenseGroup('member-1', dto)).rejects.toThrow(
      BadRequestException,
    );
    expect(expensesService.createExpense).not.toHaveBeenCalled();
    expect(expenseHasUsersService.updateUsersForExpense).not.toHaveBeenCalled();
    expect(expensesService.updateExpenseFields).not.toHaveBeenCalled();
  });

  it('accepts members and an owner without a membership row', async () => {
    const { service } = setup();

    await expect(
      service.createExpenseGroup('group-1', base, 'member-1'),
    ).resolves.toBe(true);
    await expect(service.updateExpenseGroup('member-1', base)).resolves.toBe(
      true,
    );
  });

  it.each([
    ['the chosen payer', 'owner-1', 'owner-1'],
    ['the creator when no payer is given', undefined, 'member-1'],
    ['the creator when the payer is blank', '', 'member-1'],
  ])(
    'creates the expense paid by %s',
    async (_label, ownerId, expectedPayer) => {
      const { service, expensesService } = setup();

      await service.createExpenseGroup(
        'group-1',
        { ...base, ownerId },
        'member-1',
      );

      expect(expensesService.createExpense).toHaveBeenCalledWith(
        expect.anything(),
        'member-1',
        { groupId: 'group-1', payerId: expectedPayer },
      );
    },
  );

  it('keeps former members already on the expense valid on update, but not on create', async () => {
    const { service } = setup();
    const dto = {
      ...base,
      ownerId: 'former-payer',
      splitByUsersIds: ['former-participant'],
    };

    await expect(service.updateExpenseGroup('member-1', dto)).resolves.toBe(
      true,
    );
    await expect(
      service.createExpenseGroup('group-1', dto, 'member-1'),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('GroupsService members by id', () => {
  function setup() {
    const ctx = buildService();
    const { service, groupsRepo, groupUsersService } = ctx;
    const qb: any = {};
    for (const m of ['update', 'set', 'where']) qb[m] = jest.fn(() => qb);
    qb.execute = jest.fn();
    groupsRepo.createQueryBuilder = jest.fn(() => qb);
    groupsRepo.create = jest.fn((x: any) => x);
    groupsRepo.save = jest.fn(async (x: any) => x);
    groupUsersService.addUsersToGroup = jest.fn();
    groupUsersService.updateUsersForGroup = jest.fn();
    groupUsersService.getUsersByGroupId.mockResolvedValue([
      { id: 'member-1' },
      { id: 'member-2' },
    ]);
    (service as any).usersService.findById.mockImplementation(
      async (id: string) => ({ id }),
    );
    (service as any).usersService.findByIds = jest.fn(async (ids: string[]) =>
      ids.map((id) => ({ id })),
    );
    return { ...ctx, qb };
  }
  const update = (usersIds: any) =>
    ({ name: 'Trip', currencyId: 'eur', usersIds }) as any;

  it.each([[['owner-1', 'stranger']], [[['stranger']]], ['stranger']])(
    'rejects creating a group with %j, saving nothing',
    async (usersIds: any) => {
      const { service, groupsRepo } = setup();

      await expect(
        service.createGroup({ name: 'Trip', usersIds } as any, 'owner-1'),
      ).rejects.toThrow(BadRequestException);
      expect(groupsRepo.save).not.toHaveBeenCalled();
    },
  );

  it('creates a group with just its creator', async () => {
    const { service, groupUsersService } = setup();

    await service.createGroup(
      { name: 'Trip', usersIds: ['owner-1'] } as any,
      'owner-1',
    );

    expect(groupUsersService.addUsersToGroup).toHaveBeenCalledWith(
      expect.anything(),
      [{ id: 'owner-1' }],
    );
  });

  it('rejects adding a stranger on update, changing nothing', async () => {
    const { service, qb, groupUsersService } = setup();

    await expect(
      service.updateGroup(
        'group-1',
        'owner-1',
        update(['member-1', 'stranger']),
      ),
    ).rejects.toThrow(BadRequestException);
    expect(qb.execute).not.toHaveBeenCalled();
    expect(groupUsersService.updateUsersForGroup).not.toHaveBeenCalled();
  });

  it('keeps or removes members, without enrolling the owner', async () => {
    const { service, groupUsersService } = setup();

    await service.updateGroup(
      'group-1',
      'owner-1',
      update(['member-1', 'owner-1']),
    );

    expect(groupUsersService.updateUsersForGroup).toHaveBeenCalledWith(
      'group-1',
      [{ id: 'member-1' }],
    );
  });

  it('leaves members alone when usersIds is missing', async () => {
    const { service, groupUsersService } = setup();

    await service.updateGroup('group-1', 'owner-1', update(undefined));

    expect(groupUsersService.updateUsersForGroup).not.toHaveBeenCalled();
  });
});

describe('GroupsService.updateGroup fields', () => {
  function setup() {
    const ctx = buildService();
    const qb: any = {};
    for (const m of ['update', 'set', 'where']) qb[m] = jest.fn(() => qb);
    qb.execute = jest.fn();
    ctx.groupsRepo.createQueryBuilder = jest.fn(() => qb);
    return { ...ctx, qb };
  }

  it('writes only the editable fields, ignoring id, ownerId and the rest', async () => {
    const { service, qb } = setup();

    await service.updateGroup('group-1', 'owner-1', {
      id: 'other-group',
      ownerId: 'attacker',
      createdAt: '2000-01-01',
      name: 'Trip',
      description: 'Summer',
      icon: 'plane',
      color: '#fff',
      currencyId: 'eur',
    } as any);

    expect(qb.set).toHaveBeenCalledWith({
      name: 'Trip',
      description: 'Summer',
      icon: 'plane',
      color: '#fff',
      currencyId: 'eur',
    });
  });

  it('leaves out fields that are not sent and lets description be cleared', async () => {
    const { service, qb } = setup();

    await service.updateGroup('group-1', 'owner-1', {
      description: null,
      currencyId: 'eur',
    } as any);

    expect(qb.set).toHaveBeenCalledWith({
      description: null,
      currencyId: 'eur',
    });
  });

  it.each([
    ['a non-string name', { name: { $ne: '' } }],
    ['a null icon', { icon: null }],
    ['an array color', { color: ['#fff'] }],
    ['a numeric description', { description: 42 }],
    ['a missing currencyId', { currencyId: undefined }],
    ['an object currencyId', { currencyId: { id: 'eur' } }],
  ])('rejects %s, writing nothing', async (_label, patch) => {
    const { service, qb, currenciesService } = setup();

    await expect(
      service.updateGroup('group-1', 'owner-1', {
        name: 'Trip',
        currencyId: 'eur',
        ...patch,
      } as any),
    ).rejects.toThrow(BadRequestException);
    expect(currenciesService.getById).not.toHaveBeenCalled();
    expect(qb.execute).not.toHaveBeenCalled();
  });
});

describe('GroupsService invites', () => {
  describe('createInvite', () => {
    it('lets a member create an invite', async () => {
      const { service, groupInvitesService } = buildService();

      await expect(
        service.createInvite('group-1', 'member-1'),
      ).resolves.toEqual({ token: 'token', expiresAt: new Date('2027-01-01') });
      expect(groupInvitesService.create).toHaveBeenCalledWith(
        'group-1',
        'member-1',
      );
    });

    it('refuses someone outside the group', async () => {
      const { service, groupUsersService, groupInvitesService } =
        buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(false);

      await expect(
        service.createInvite('group-1', 'stranger'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(groupInvitesService.create).not.toHaveBeenCalled();
    });
  });

  describe('revokeInvites', () => {
    it('lets the owner revoke every pending invite', async () => {
      const { service, groupInvitesService } = buildService();

      await expect(
        service.revokeInvites('group-1', 'owner-1'),
      ).resolves.toEqual({ revoked: 2 });
      expect(groupInvitesService.revokeAllForGroup).toHaveBeenCalledWith(
        'group-1',
      );
    });

    it('refuses anyone but the owner', async () => {
      const { service, groupsRepo, groupInvitesService } = buildService();
      groupsRepo.findOne.mockResolvedValue(null);

      await expect(
        service.revokeInvites('group-1', 'member-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(groupInvitesService.revokeAllForGroup).not.toHaveBeenCalled();
    });
  });

  describe('acceptInvite', () => {
    it('uses up the invite, adds the user and notifies the group', async () => {
      const {
        service,
        groupUsersService,
        groupInvitesService,
        notificationsService,
        manager,
      } = buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(false);
      groupUsersService.addUsersToGroup = jest.fn();

      await service.acceptInvite('token', 'member-1');

      expect(groupInvitesService.consume).toHaveBeenCalledWith(
        'invite-1',
        manager,
      );
      expect(groupUsersService.addUsersToGroup).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'group-1' }),
        [expect.objectContaining({ id: 'member-1' })],
        manager,
      );
      expect(notificationsService.createForUsers).toHaveBeenCalledWith(
        ['owner-1'],
        NotificationType.GROUP_MEMBER_JOINED,
        { actorName: 'Member', groupName: 'Trip' },
      );
    });

    it('notifies only after the commit, and a failed notification does not fail the join', async () => {
      const { service, groupUsersService, notificationsService, dataSource } =
        buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(false);
      groupUsersService.addUsersToGroup = jest.fn();
      let committed = false;
      dataSource.transaction.mockImplementation(async (work: any) => {
        await work({});
        committed = true;
      });
      notificationsService.createForUsers.mockImplementation(async () => {
        expect(committed).toBe(true);
        throw new Error('notifications down');
      });

      await expect(
        service.acceptInvite('token', 'member-1'),
      ).resolves.toMatchObject({ id: 'group-1' });
      expect(notificationsService.createForUsers).toHaveBeenCalledTimes(1);
    });

    it('returns only the group id, never the raw entity', async () => {
      const { service, groupUsersService } = buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(false);
      groupUsersService.addUsersToGroup = jest.fn();

      await expect(service.acceptInvite('token', 'member-1')).resolves.toEqual({
        id: 'group-1',
      });
      // Already a member, or the owner: same shape.
      groupUsersService.isUserInGroup.mockResolvedValue(true);
      await expect(service.acceptInvite('token', 'member-1')).resolves.toEqual({
        id: 'group-1',
      });
      await expect(service.acceptInvite('token', 'owner-1')).resolves.toEqual({
        id: 'group-1',
      });
    });

    it('treats a concurrent join of the same user as already in the group', async () => {
      const { service, groupUsersService, notificationsService } =
        buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(false);
      groupUsersService.addUsersToGroup = jest.fn().mockRejectedValue(
        Object.assign(new Error('Duplicate entry'), {
          driverError: { code: 'ER_DUP_ENTRY' },
        }),
      );

      await expect(
        service.acceptInvite('token', 'member-1'),
      ).resolves.toMatchObject({ id: 'group-1' });
      expect(notificationsService.createForUsers).not.toHaveBeenCalled();
    });

    it('sends no notification when the transaction fails', async () => {
      const { service, groupUsersService, notificationsService } =
        buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(false);
      groupUsersService.addUsersToGroup = jest
        .fn()
        .mockRejectedValue(new Error('db down'));

      await expect(service.acceptInvite('token', 'member-1')).rejects.toThrow(
        'db down',
      );
      expect(notificationsService.createForUsers).not.toHaveBeenCalled();
    });

    it('uses up the invite in the same transaction that adds the member', async () => {
      const { service, groupUsersService, groupInvitesService, dataSource } =
        buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(false);
      groupUsersService.addUsersToGroup = jest
        .fn()
        .mockRejectedValue(new Error('db down'));

      await expect(service.acceptInvite('token', 'member-1')).rejects.toThrow(
        'db down',
      );
      // Both writes ran inside the one transaction, so the failure rolls
      // the invite back to unused.
      expect(dataSource.transaction).toHaveBeenCalledTimes(1);
      const [manager] = groupInvitesService.consume.mock.calls[0].slice(1);
      expect(manager).toBeDefined();
      expect(groupUsersService.addUsersToGroup.mock.calls[0][2]).toBe(manager);
    });

    it('rejects an unknown, expired, used or revoked token', async () => {
      const { service, groupUsersService, groupInvitesService } =
        buildService();
      groupInvitesService.findUsable.mockResolvedValue(null);
      groupUsersService.addUsersToGroup = jest.fn();

      await expect(
        service.acceptInvite('token', 'member-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(groupUsersService.addUsersToGroup).not.toHaveBeenCalled();
    });

    it('rejects a token another request used first', async () => {
      const { service, groupUsersService, groupInvitesService } =
        buildService();
      groupUsersService.isUserInGroup.mockResolvedValue(false);
      groupUsersService.addUsersToGroup = jest.fn();
      groupInvitesService.consume.mockResolvedValue(false);

      await expect(
        service.acceptInvite('token', 'member-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(groupUsersService.addUsersToGroup).not.toHaveBeenCalled();
    });

    it('does not use up the invite for someone already in the group', async () => {
      const { service, groupInvitesService } = buildService();

      await expect(
        service.acceptInvite('token', 'member-1'),
      ).resolves.toMatchObject({ id: 'group-1' });
      await service.acceptInvite('token', 'owner-1');
      expect(groupInvitesService.consume).not.toHaveBeenCalled();
    });
  });

  it('revokes the invites of a member who leaves', async () => {
    const { service, groupInvitesService } = buildService();

    await service.leaveGroup('group-1', 'member-1');

    expect(groupInvitesService.revokeCreatedBy).toHaveBeenCalledWith(
      'group-1',
      'member-1',
    );
  });

  it('revokes the invites of a member the owner removes', async () => {
    const { service, groupsRepo, groupUsersService, groupInvitesService } =
      buildService();
    const qb: any = {};
    for (const m of ['update', 'set', 'where']) qb[m] = jest.fn(() => qb);
    qb.execute = jest.fn();
    groupsRepo.createQueryBuilder = jest.fn(() => qb);
    groupUsersService.getUsersByGroupId.mockResolvedValue([
      { id: 'member-1' },
      { id: 'member-2' },
    ]);
    groupUsersService.updateUsersForGroup = jest.fn();
    (service as any).usersService.findByIds = jest.fn().mockResolvedValue([]);

    await service.updateGroup('group-1', 'owner-1', {
      name: 'Trip',
      currencyId: 'eur',
      usersIds: ['owner-1', 'member-1'],
    } as any);

    expect(groupInvitesService.revokeCreatedBy).toHaveBeenCalledTimes(1);
    expect(groupInvitesService.revokeCreatedBy).toHaveBeenCalledWith(
      'group-1',
      'member-2',
    );
  });
});
