import {
  GroupInvitesService,
  MAX_PENDING_INVITES_PER_CREATOR,
} from './group-invites.service';

function buildService() {
  const qb: any = {};
  for (const m of ['update', 'set', 'where', 'andWhere'])
    qb[m] = jest.fn(() => qb);
  qb.execute = jest.fn().mockResolvedValue({ affected: 1 });

  const repo: any = {
    insert: jest.fn().mockResolvedValue(undefined),
    findOne: jest.fn().mockResolvedValue(null),
    find: jest.fn().mockResolvedValue([]),
    update: jest.fn().mockResolvedValue({ affected: 3 }),
    delete: jest.fn().mockResolvedValue(undefined),
    createQueryBuilder: jest.fn(() => qb),
  };

  return { service: new GroupInvitesService(repo), repo, qb };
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
      usedAt: null,
      revokedAt: null,
    });
  });

  it('expires invites after 7 days', async () => {
    const { service } = buildService();
    const before = Date.now();

    const { expiresAt } = await service.create('group-1', 'user-1');

    const days = (expiresAt.getTime() - before) / (24 * 60 * 60 * 1000);
    expect(days).toBeGreaterThan(6.99);
    expect(days).toBeLessThan(7.01);
  });

  it('cleans up dead invites of the group when creating one', async () => {
    const { service, repo } = buildService();

    await service.create('group-1', 'user-1');

    expect(repo.delete).toHaveBeenCalledTimes(1);
    const criteria = repo.delete.mock.calls[0][0];
    expect(criteria).toHaveLength(3);
    for (const where of criteria) expect(where.groupId).toBe('group-1');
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
    expect(query.where).toHaveProperty('usedAt');
    expect(query.where).toHaveProperty('revokedAt');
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

    // Only the dead-invite cleanup.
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
    expect(where).toHaveProperty('usedAt');
    expect(where).toHaveProperty('revokedAt');
    expect(where).toHaveProperty('expiresAt');
  });

  it('consumes an invite only if the conditional update changed it', async () => {
    const { service, qb } = buildService();

    await expect(service.consume('invite-1', 'user-1')).resolves.toBe(true);
    expect(qb.andWhere).toHaveBeenCalledWith('used_at IS NULL');
    expect(qb.andWhere).toHaveBeenCalledWith('revoked_at IS NULL');

    qb.execute.mockResolvedValue({ affected: 0 });
    await expect(service.consume('invite-1', 'user-2')).resolves.toBe(false);
  });

  it('revokes pending invites of a group, or of one creator', async () => {
    const { service, repo } = buildService();

    await expect(service.revokeAllForGroup('group-1')).resolves.toBe(3);
    expect(repo.update.mock.calls[0][0]).toMatchObject({ groupId: 'group-1' });
    expect(repo.update.mock.calls[0][1].revokedAt).toBeInstanceOf(Date);

    await service.revokeCreatedBy('group-1', 'user-1');
    expect(repo.update.mock.calls[1][0]).toMatchObject({
      groupId: 'group-1',
      createdBy: 'user-1',
    });
  });
});
