import { NotFoundException } from '@nestjs/common';
import { GroupHasUsersService } from './group-has-users.service';
import { DataSource } from 'typeorm';
import { createService } from '../../testing/create-service';
import { GroupHasUsers } from './entities/group-has-users.entity';

describe('GroupHasUsersService.removeMembership', () => {
  function buildService(affected: number) {
    const manager = {
      delete: jest.fn().mockResolvedValue({ affected }),
    };

    const dataSource: any = {
      transaction: jest.fn(async (cb: any) => cb(manager)),
    };

    const service = createService(GroupHasUsersService, [
      [DataSource, dataSource],
    ]);

    return { service, manager, dataSource };
  }

  it("deletes exactly the caller's own group_has_users row inside a transaction", async () => {
    const { service, manager, dataSource } = buildService(1);

    await service.removeMembership('group-1', 'member-1');

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(manager.delete).toHaveBeenCalledWith(GroupHasUsers, {
      groupId: 'group-1',
      userId: 'member-1',
    });
  });

  it('throws NotFoundException when no membership row matched (not a member / already left)', async () => {
    const { service } = buildService(0);

    await expect(
      service.removeMembership('group-1', 'stranger-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('is safe to call repeatedly: a second leave attempt fails clearly instead of throwing an unhandled error', async () => {
    const { service } = buildService(0);

    await expect(
      service.removeMembership('group-1', 'member-1'),
    ).rejects.toThrow('You are not a member of this group');
  });
});

describe('GroupHasUsersService.getUsersByGroupId', () => {
  it('never returns the password hash or other private user columns', async () => {
    const repo: any = {
      find: jest.fn().mockResolvedValue([
        {
          user: {
            id: 'member-1',
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'a@b.c',
            alias: 'ada',
            password: 'HASH',
            googleId: 'google',
            appleId: 'apple',
            appVersion: '1.0.0',
          },
        },
      ]),
    };
    const service = createService(GroupHasUsersService, [
      [GroupHasUsers, repo],
    ]);

    const [user] = await service.getUsersByGroupId('group-1');

    expect(Object.keys(user).sort()).toEqual([
      'alias',
      'currency',
      'email',
      'firstName',
      'id',
      'lastName',
    ]);
    expect(user).toMatchObject({
      id: 'member-1',
      email: 'a@b.c',
      alias: 'ada',
    });
  });
});
