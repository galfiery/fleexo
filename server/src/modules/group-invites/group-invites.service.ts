import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import {
  EntityManager,
  In,
  LessThanOrEqual,
  MoreThan,
  Repository,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { GroupInvite } from './entities/group-invite.entity';

/** How long an invite link stays valid. */
export const GROUP_INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Most pending invites one member can have for one group. Every share
 * creates one (even if the share sheet is then dismissed), so without a
 * cap the table grows without bound; past it the oldest ones stop working.
 */
export const MAX_PENDING_INVITES_PER_CREATOR = 20;

/** 32 random bytes in base64url: 43 characters, no padding. */
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;

export interface CreatedGroupInvite {
  token: string;
  expiresAt: Date;
}

/**
 * Group invite tokens: random, stored hashed, single-use, with an expiry,
 * revocable. Using or revoking an invite deletes it. Access checks (who
 * may invite, who may revoke) are the caller's job, see GroupsService.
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
    // No cron: expired invites of this group are swept here instead (used
    // and revoked ones are already gone).
    await this.deleteExpiredInvites(groupId);
    await this.deleteOldestBeyondCap(groupId, createdBy);

    const token = randomBytes(32).toString('base64url');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + GROUP_INVITE_TTL_MS);

    await this.invitesRepo.insert({
      id: uuidv4(),
      groupId,
      createdBy,
      tokenHash: GroupInvitesService.hashToken(token),
      expiresAt,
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
        expiresAt: MoreThan(new Date()),
      },
    });
  }

  /**
   * Uses the invite up by deleting it: nothing is kept about who used it.
   * A single conditional DELETE, so two concurrent requests can't both use
   * the same token: only the one that removed the row gets true. Pass
   * `manager` to run it inside the caller's transaction, so a failure later
   * on gives the invite back.
   */
  async consume(inviteId: string, manager?: EntityManager): Promise<boolean> {
    const repo = manager
      ? manager.getRepository(GroupInvite)
      : this.invitesRepo;
    const now = new Date();
    const result = await repo
      .createQueryBuilder()
      .delete()
      .from(GroupInvite)
      .where('id = :inviteId', { inviteId })
      .andWhere('expires_at > :now', { now })
      .execute();

    return result.affected === 1;
  }

  /** Revokes (deletes) every pending invite of the group. Returns how many. */
  async revokeAllForGroup(groupId: string): Promise<number> {
    return this.revokePending({ groupId });
  }

  /** Revokes (deletes) the pending invites a user created for a group. */
  async revokeCreatedBy(groupId: string, userId: string): Promise<number> {
    return this.revokePending({ groupId, createdBy: userId });
  }

  async deleteByGroupId(groupId: string): Promise<void> {
    await this.invitesRepo.delete({ groupId });
  }

  /**
   * Deletes the pending invites matching `where`. Expired ones are left to
   * the sweep in create(), so the count is of links that actually stopped
   * working.
   */
  private async revokePending(
    where: Pick<Partial<GroupInvite>, 'groupId' | 'createdBy'>,
  ): Promise<number> {
    const result = await this.invitesRepo.delete({
      ...where,
      expiresAt: MoreThan(new Date()),
    });

    return result.affected ?? 0;
  }

  /**
   * Makes room for the invite about to be created: keeps the creator's
   * newest MAX - 1 pending invites for the group and deletes the rest.
   * Deleting the oldest rather than refusing, because a member can't
   * revoke their own links and would otherwise be stuck for days.
   */
  private async deleteOldestBeyondCap(
    groupId: string,
    createdBy: string,
  ): Promise<void> {
    const excess = await this.invitesRepo.find({
      select: { id: true },
      where: {
        groupId,
        createdBy,
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: MAX_PENDING_INVITES_PER_CREATOR - 1,
    });
    if (!excess.length) return;

    await this.invitesRepo.delete({ id: In(excess.map((i) => i.id)) });
  }

  private async deleteExpiredInvites(groupId: string): Promise<void> {
    await this.invitesRepo.delete({
      groupId,
      expiresAt: LessThanOrEqual(new Date()),
    });
  }
}
