import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import {
  EntityManager,
  IsNull,
  LessThanOrEqual,
  MoreThan,
  Not,
  Repository,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { GroupInvite } from './entities/group-invite.entity';

/** How long an invite link stays valid. */
export const GROUP_INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** 32 random bytes in base64url: 43 characters, no padding. */
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;

export interface CreatedGroupInvite {
  token: string;
  expiresAt: Date;
}

/**
 * Group invite tokens: random, stored hashed, single-use, with an expiry,
 * revocable. Access checks (who may invite, who may revoke) are the
 * caller's job, see GroupsService.
 */
@Injectable()
export class GroupInvitesService {
  constructor(
    @InjectRepository(GroupInvite)
    private readonly invitesRepo: Repository<GroupInvite>,
  ) {}

  static hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async create(
    groupId: string,
    createdBy: string,
  ): Promise<CreatedGroupInvite> {
    // No cron: dead invites of this group are cleaned up here instead.
    await this.deleteDeadInvites(groupId);

    const token = randomBytes(32).toString('base64url');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + GROUP_INVITE_TTL_MS);

    await this.invitesRepo.insert({
      id: uuidv4(),
      groupId,
      createdBy,
      tokenHash: GroupInvitesService.hashToken(token),
      expiresAt,
      usedAt: null,
      usedBy: null,
      revokedAt: null,
      createdAt: now,
    });

    return { token, expiresAt };
  }

  /** The invite the token belongs to, if it can still be used. */
  async findUsable(token: string): Promise<GroupInvite | null> {
    if (typeof token !== 'string' || !TOKEN_FORMAT.test(token)) return null;

    return this.invitesRepo.findOne({
      where: {
        tokenHash: GroupInvitesService.hashToken(token),
        usedAt: IsNull(),
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
    });
  }

  /**
   * Marks the invite used by `userId`. A single conditional UPDATE, so two
   * concurrent requests can't both use the same token: only the one that
   * changed the row gets true. Pass `manager` to run it inside the
   * caller's transaction, so a failure later on gives the invite back.
   */
  async consume(
    inviteId: string,
    userId: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const repo = manager
      ? manager.getRepository(GroupInvite)
      : this.invitesRepo;
    const now = new Date();
    const result = await repo
      .createQueryBuilder()
      .update(GroupInvite)
      .set({ usedAt: now, usedBy: userId })
      .where('id = :inviteId', { inviteId })
      .andWhere('used_at IS NULL')
      .andWhere('revoked_at IS NULL')
      .andWhere('expires_at > :now', { now })
      .execute();

    return result.affected === 1;
  }

  /** Revokes every pending invite of the group. Returns how many. */
  async revokeAllForGroup(groupId: string): Promise<number> {
    return this.revokePending({ groupId });
  }

  /** Revokes the pending invites a user created for a group. */
  async revokeCreatedBy(groupId: string, userId: string): Promise<number> {
    return this.revokePending({ groupId, createdBy: userId });
  }

  async deleteByGroupId(groupId: string): Promise<void> {
    await this.invitesRepo.delete({ groupId });
  }

  private async revokePending(
    where: Pick<Partial<GroupInvite>, 'groupId' | 'createdBy'>,
  ): Promise<number> {
    const now = new Date();
    const result = await this.invitesRepo.update(
      {
        ...where,
        usedAt: IsNull(),
        revokedAt: IsNull(),
        expiresAt: MoreThan(now),
      },
      { revokedAt: now },
    );

    return result.affected ?? 0;
  }

  private async deleteDeadInvites(groupId: string): Promise<void> {
    const now = new Date();
    await this.invitesRepo.delete([
      { groupId, expiresAt: LessThanOrEqual(now) },
      { groupId, usedAt: Not(IsNull()) },
      { groupId, revokedAt: Not(IsNull()) },
    ]);
  }
}
