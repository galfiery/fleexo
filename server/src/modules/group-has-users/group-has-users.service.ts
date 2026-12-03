import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Not, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { GroupHasUsers } from './entities/group-has-users.entity';
import { Group } from '../groups/entities/groups.entity';
import { User } from '../users/entities/users.entity';
import { UserBase } from '../users/dto/user.dto';
import { UserMapper } from '../users/mappers/user.mapper';

@Injectable()
export class GroupHasUsersService {
    constructor(
        @InjectRepository(GroupHasUsers)
        private readonly groupUsersRepo: Repository<GroupHasUsers>,
        private readonly dataSource: DataSource,
    ) {}

    async addUsersToGroup(group: Group, users: User[]): Promise<void> {
        if (!users?.length) return;

        const records = users.map(user =>
            this.groupUsersRepo.create({
                id: uuidv4(),
                groupId: group.id,
                userId: user.id,
                createdAt: new Date(),
                updatedAt: new Date(),
            }),
        );

        await this.groupUsersRepo.save(records);
    }

    async updateUsersForGroup(
        groupId: string,
        users: User[],
    ): Promise<void> {
        const existing = await this.groupUsersRepo.find({
            where: { groupId },
        });

        const existingIds = new Set(existing.map(r => r.userId));
        const newIds = new Set(users.map(u => u.id));

        const toRemove = existing.filter(r => !newIds.has(r.userId));
        const toAdd = users.filter(u => !existingIds.has(u.id));

        if (toRemove.length) await this.groupUsersRepo.remove(toRemove);

        if (toAdd.length) await this.addUsersToGroupMinimal(groupId, toAdd);
    }

    async deleteUsersByGroupId(groupId: string): Promise<void> {
        await this.groupUsersRepo.delete({ groupId });
    }

    async getUsersByGroupId(groupId: string): Promise<UserBase[]> {
        const rows = await this.groupUsersRepo.find({
            where: { groupId },
            relations: ['user'],
        });

        // Mapped, never the raw entity: these reach API responses, and User
        // carries the password hash.
        return rows.map(r => UserMapper.toUserBase(r.user));
    }

    async isUserInGroup(
        groupId: string,
        userId: string,
    ): Promise<boolean> {
        const count = await this.groupUsersRepo.count({
            where: { groupId, userId },
        });

        return count > 0;
    }

    /**
     * Owner leaves the group: hands ownership to the earliest-joined member
     * OTHER than the owner, who is then removed from group_has_users, so the
     * group always has exactly one owner. Returns false when there's no
     * other member to hand ownership to, so the caller can reject the leave.
     *
     * The `userId != ownerId` exclusion matters because group creation adds
     * the creator to group_has_users alongside setting them as owner (see
     * GroupForm's usersIds, which always includes the creator's own id) —
     * without it, a sole-owner "leave" could pick the owner's own row as
     * successor, silently no-op the ownerId update, and delete their row,
     * leaving the group's ownerId unchanged but the owner no longer able to
     * find or manage it.
     */
    async transferOwnershipToEarliestMember(groupId: string, ownerId: string): Promise<boolean> {
        return this.dataSource.transaction(async (manager) => {
            const successor = await manager.findOne(GroupHasUsers, {
                where: { groupId, userId: Not(ownerId) },
                order: { createdAt: 'ASC' },
            });
            if (!successor) return false;

            await manager.update(Group, { id: groupId }, { ownerId: successor.userId });
            await manager.delete(GroupHasUsers, { id: successor.id });
            // Clean up the outgoing owner's own row too, if creation left
            // one behind — otherwise they'd still match a member-side
            // lookup for a group they no longer own or belong to.
            await manager.delete(GroupHasUsers, { groupId, userId: ownerId });

            return true;
        });
    }

    /**
     * Removes a single membership row (group_has_users). This only ever
     * touches the membership join table — it never deletes or reassigns
     * expenses, so historical financial records stay intact and still
     * reference the original user.
     */
    async removeMembership(groupId: string, userId: string): Promise<void> {
        await this.dataSource.transaction(async (manager) => {
            const result = await manager.delete(GroupHasUsers, {
                groupId,
                userId,
            });

            if (!result.affected) {
                throw new NotFoundException('You are not a member of this group');
            }
        });
    }

    async getUsersByGroupIds(
        groupIds: string[],
    ): Promise<Map<string, UserBase[]>> {
        if (!groupIds.length) return new Map();

        const rows = await this.groupUsersRepo.find({
            where: { groupId: In(groupIds) },
            relations: ['user', 'group', 'group.currency'],
        });

        const map = new Map<string, UserBase[]>();

        for (const row of rows) {
            if (!map.has(row.groupId)) map.set(row.groupId, []);

            map.get(row.groupId)!.push({
                id: row.user.id,
                firstName: row.user.firstName,
                lastName: row.user.lastName,
                alias: row.user.alias || '',
                email: row.user.email,
                currency: row.user.currency,
            });
        }

        return map;
    }

    private async addUsersToGroupMinimal(
        groupId: string,
        users: User[],
    ): Promise<void> {
        const records = users.map(user =>
            this.groupUsersRepo.create({
                id: uuidv4(),
                groupId,
                userId: user.id,
                createdAt: new Date(),
                updatedAt: new Date(),
            }),
        );

        await this.groupUsersRepo.save(records);
    }
}
