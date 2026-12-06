import { ExpenseHasUsersService } from '../expense-has-users/expense-has-users.service';
import { ExpenseMapper } from '../expenses/mappers/expense.mapper';
import { GroupsService } from '../groups/groups.service';
import { WalletsService } from '../wallets/wallets.service';
import { GroupHasUsersService } from '../group-has-users/group-has-users.service';
import { ExpenseHasUsers } from '../expense-has-users/entities/expense-has-users.entity';
import { Group } from '../groups/entities/groups.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { DataSource } from 'typeorm';
import { createService } from '../../testing/create-service';
import { UsersService } from './users.service';

// Every response that embeds a user must go through UserMapper: the raw User
// entity carries the password hash.
describe('user data exposed in API responses', () => {
  const rawUser: any = {
    id: 'user-1',
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'a@b.c',
    password: 'SECRET_HASH',
    googleId: 'SECRET_GOOGLE',
    appleId: 'SECRET_APPLE',
  };
  const expectSafe = (response: unknown) => {
    expect(JSON.stringify(response)).toContain('a@b.c');
    expect(JSON.stringify(response)).not.toContain('SECRET');
  };
  const usersService: any = {
    findById: jest.fn().mockResolvedValue(rawUser),
    findByIds: jest.fn().mockResolvedValue([rawUser]),
  };

  it('expense participants', async () => {
    const service = createService(ExpenseHasUsersService, [
      [ExpenseHasUsers, { find: async () => [{ user: rawUser }] }],
    ]);

    expectSafe(await service.getExpenseUsers('exp-1'));
  });

  it('expense detail owner', () => {
    expectSafe(
      ExpenseMapper.toExpenseDetail({ amount: 1, owner: rawUser } as any),
    );
  });

  describe('groups', () => {
    const group = { id: 'group-1', ownerId: 'user-1', owner: rawUser };
    const service = createService(GroupsService, [
      [
        Group,
        {
          create: (x: any) => x,
          save: async (x: any) => x,
          findOne: async () => group,
        },
      ],
      [
        GroupHasUsersService,
        {
          getUsersByGroupId: async () => [],
          addUsersToGroup: async () => undefined,
        },
      ],
      [UsersService, usersService],
    ]);

    it('created group', async () => {
      expectSafe(
        await service.createGroup(
          { name: 'Trip', usersIds: ['user-1'] } as any,
          'user-1',
        ),
      );
    });

    it('detail', async () => {
      expectSafe(await service.getGroupDetail('group-1', 'user-1'));
    });

    it('users including the owner', async () => {
      expectSafe(await service.getGroupUsers('group-1', 'user-1', true));
    });
  });

  describe('wallets', () => {
    const wallet = {
      id: 'w-1',
      title: 'Main',
      isDefault: true,
      ownerId: 'user-1',
      owner: rawUser,
    };
    const repo: any = {
      find: async () => [wallet],
      findOne: async () => ({ ...wallet }),
      create: (x: any) => x,
      save: async (x: any) => x,
    };
    const dataSource: any = {
      transaction: async (cb: any) => cb({ getRepository: () => repo }),
    };
    const service = createService(WalletsService, [
      [Wallet, repo],
      [UsersService, usersService],
      [DataSource, dataSource],
    ]);

    it('list', async () =>
      expectSafe(await service.getWalletsByOwner('user-1')));
    it('create', async () =>
      expectSafe(
        await service.createWallet({ title: 'New', ownerId: 'user-1' }),
      ));
    it('update', async () =>
      expectSafe(
        await service.updateWallet('user-1', 'w-1', { title: 'New' } as any),
      ));
    it('set default', async () =>
      expectSafe(await service.setDefaultWallet('user-1', 'w-1')));
  });
});
