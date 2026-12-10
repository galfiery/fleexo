import {
  GroupInvitesService,
  MAX_PENDING_INVITES_PER_CREATOR,
} from './group-invites.service';
import { createService } from '../../testing/create-service';
import { GroupInvite } from './entities/group-invite.entity';

function buildService() {
  const qb: any = {};
  for (const m of ['delete', 'from', 'where', 'andWhere'])
    qb[m] = jest.fn(() => qb);
  qb.execute = jest.fn().mockResolvedValue({ affected: 1 });

  const repo: any = {
    insert: jest.fn().mockResolvedValue(undefined),
    findOne: jest.fn().mockResolvedValue(null),
    find: jest.fn().mockResolvedValue([]),
    delete: jest.fn().mockResolvedValue({ affected: 3 }),
    createQueryBuilder: jest.fn(() => qb),
  };

  const service = createService(GroupInvitesService, [[GroupInvite, repo]]);
  return { service, repo, qb };
}

describe('GroupInvitesService', () => {
  it('creates a random token and stores only its hash', async () => {
    const { service, repo } = buildService();

    const first = await service.create('group-1', 'user-1');
    const second = await service.create('group-1', 'user-1');

    expect(first.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.token).not.toBe(second.token);

    const stored = repo.insert.mock.calls[0][0];
    expect(stored.tokenHash).toBe(GroupInvitesService.hashToken(first.token));
    expect(stored.tokenHash).not.toContain(first.token);
    expect(JSON.stringify(stored)).not.toContain(first.token);
    expect(stored).toMatchObject({
      groupId: 'group-1',
      createdBy: 'user-1',
    });
    // No state columns: used and revoked invites are deleted.
    expect(stored).not.toHaveProperty('usedAt');
    expect(stored).not.toHaveProperty('usedBy');
    expect(stored).not.toHaveProperty('revokedAt');
  });

  it('expires invites after 7 days', async () => {
    const { service } = buildService();
    const before = Date.now();

    const { expiresAt } = await service.create('group-1', 'user-1');

    const days = (expiresAt.getTime() - before) / (24 * 60 * 60 * 1000);
    expect(days).toBeGreaterThan(6.99);
    expect(days).toBeLessThan(7.01);
  });

  it('sweeps the expired invites of the group when creating one', async () => {
    const { service, repo } = buildService();

    await service.create('group-1', 'user-1');

    expect(repo.delete).toHaveBeenCalledTimes(1);
    const where = repo.delete.mock.calls[0][0];
    expect(where.groupId).toBe('group-1');
    expect(where).toHaveProperty('expiresAt');
  });

  it('keeps at most the cap of pending invites per creator', async () => {
    const { service, repo } = buildService();
    repo.find.mockResolvedValue([{ id: 'old-1' }, { id: 'old-2' }]);

    await service.create('group-1', 'user-1');

    const query = repo.find.mock.calls[0][0];
    expect(query.where).toMatchObject({
      groupId: 'group-1',
      createdBy: 'user-1',
    });
    expect(query.where).toHaveProperty('expiresAt');
    expect(query.order).toMatchObject({ createdAt: 'DESC' });
    // Room for the new one: the newest MAX - 1 stay.
    expect(query.skip).toBe(MAX_PENDING_INVITES_PER_CREATOR - 1);

    expect(repo.delete).toHaveBeenCalledTimes(2);
    const { id } = repo.delete.mock.calls[1][0];
    expect(id.value).toEqual(['old-1', 'old-2']);
    // Deleted before the new invite is stored.
    expect(repo.delete.mock.invocationCallOrder[1]).toBeLessThan(
      repo.insert.mock.invocationCallOrder[0],
    );
  });

  it('deletes nothing more while under the cap', async () => {
    const { service, repo } = buildService();

    await service.create('group-1', 'user-1');

    // Only the expired-invite sweep.
    expect(repo.delete).toHaveBeenCalledTimes(1);
  });

  it('never queries a malformed token', async () => {
    const { service, repo } = buildService();

    for (const token of ['', 'short', 'a'.repeat(44), `${'a'.repeat(42)}!`]) {
      await expect(service.findUsable(token)).resolves.toBeNull();
    }
    expect(repo.findOne).not.toHaveBeenCalled();
  });

  it('looks a token up by hash, only among usable invites', async () => {
    const { service, repo } = buildService();
    const token = 'a'.repeat(43);

    await service.findUsable(token);

    const { where } = repo.findOne.mock.calls[0][0];
    expect(where.tokenHash).toBe(GroupInvitesService.hashToken(token));
    expect(where).toHaveProperty('expiresAt');
  });

  it('consumes an invite by deleting it, only if still unexpired and present', async () => {
    const { service, qb } = buildService();

    await expect(service.consume('invite-1')).resolves.toBe(true);
    expect(qb.delete).toHaveBeenCalled();
    expect(qb.where).toHaveBeenCalledWith('id = :inviteId', {
      inviteId: 'invite-1',
    });
    expect(qb.andWhere).toHaveBeenCalledWith('expires_at > :now', {
      now: expect.any(Date),
    });

    // Another request deleted it first.
    qb.execute.mockResolvedValue({ affected: 0 });
    await expect(service.consume('invite-1')).resolves.toBe(false);
  });

  it('runs the delete inside the caller transaction when given a manager', async () => {
    const { service, repo, qb } = buildService();
    const manager: any = {
      getRepository: jest.fn(() => ({ createQueryBuilder: () => qb })),
    };

    await service.consume('invite-1', manager);

    expect(manager.getRepository).toHaveBeenCalled();
    expect(repo.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('revokes pending invites of a group, or of one creator, by deleting them', async () => {
    const { service, repo } = buildService();

    await expect(service.revokeAllForGroup('group-1')).resolves.toBe(3);
    expect(repo.delete.mock.calls[0][0]).toMatchObject({ groupId: 'group-1' });
    expect(repo.delete.mock.calls[0][0]).not.toHaveProperty('createdBy');
    // Only pending ones: the count is of links that stopped working.
    expect(repo.delete.mock.calls[0][0]).toHaveProperty('expiresAt');

    await service.revokeCreatedBy('group-1', 'user-1');
    expect(repo.delete.mock.calls[1][0]).toMatchObject({
      groupId: 'group-1',
      createdBy: 'user-1',
    });
  });
});
