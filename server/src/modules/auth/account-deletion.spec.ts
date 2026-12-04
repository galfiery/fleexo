import { Group } from '../groups/entities/groups.entity';
import { GroupHasUsers } from '../group-has-users/entities/group-has-users.entity';
import { GroupInvite } from '../group-invites/entities/group-invite.entity';
import { User } from '../users/entities/users.entity';
import { deleteAccountData } from './account-deletion';

// Foreign keys can't be exercised with a mock: this covers the decisions only.
function setup({ successor, shared }: { successor?: any; shared: boolean }) {
  const qb: any = {};
  for (const m of ['update', 'where']) qb[m] = jest.fn(() => qb);
  qb.set = jest.fn(() => qb);
  qb.execute = jest.fn();

  const manager: any = {
    findOne: jest.fn(async (entity: any) => {
      if (entity === User) return { id: 'user-1', email: 'a@b.c' };
      if (entity === GroupHasUsers) return successor ?? null;
      return null;
    }),
    find: jest.fn(async (entity: any) =>
      entity === Group ? [{ id: 'group-1' }] : [],
    ),
    exists: jest.fn(async () => shared),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(() => qb),
  };
  return { manager, qb };
}

describe('deleteAccountData', () => {
  it('hands a shared group over and keeps it', async () => {
    const { manager } = setup({
      successor: { userId: 'user-2' },
      shared: false,
    });

    await deleteAccountData(manager, 'user-1');

    expect(manager.update).toHaveBeenCalledWith(
      Group,
      { id: 'group-1' },
      { ownerId: 'user-2' },
    );
    expect(manager.delete).toHaveBeenCalledWith(GroupHasUsers, {
      groupId: 'group-1',
      userId: 'user-2',
    });
    expect(manager.delete).not.toHaveBeenCalledWith(Group, expect.anything());
  });

  it('deletes a group nobody else belongs to, and the user row', async () => {
    const { manager } = setup({ shared: false });

    await deleteAccountData(manager, 'user-1');

    expect(manager.delete).toHaveBeenCalledWith(Group, expect.anything());
    expect(manager.delete).toHaveBeenCalledWith(User, { id: 'user-1' });
  });

  it('anonymizes the user row when shared expenses still reference it', async () => {
    const { manager, qb } = setup({ shared: true });

    await deleteAccountData(manager, 'user-1');

    expect(manager.delete).not.toHaveBeenCalledWith(User, expect.anything());
    expect(qb.set).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'deleted-user-1@deleted.invalid',
        googleId: null,
        appleId: null,
        isActive: false,
      }),
    );
  });

  it('removes the invites the user created and unlinks the ones they used', async () => {
    const { manager } = setup({ shared: false });

    await deleteAccountData(manager, 'user-1');

    expect(manager.delete).toHaveBeenCalledWith(GroupInvite, {
      createdBy: 'user-1',
    });
    expect(manager.update).toHaveBeenCalledWith(
      GroupInvite,
      { usedBy: 'user-1' },
      { usedBy: null },
    );
  });
});
