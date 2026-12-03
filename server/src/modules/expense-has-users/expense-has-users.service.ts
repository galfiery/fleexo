import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { ExpenseHasUsers } from './entities/expense-has-users.entity';
import { UserBase } from '../users/dto/user.dto';
import { UserMapper } from '../users/mappers/user.mapper';

@Injectable()
export class ExpenseHasUsersService {
    constructor(
        @InjectRepository(ExpenseHasUsers)
        private readonly expenseHasUsersRepo: Repository<ExpenseHasUsers>,
    ) {}

    async getExpenseUsers(expenseId: string): Promise<UserBase[]> {
        const expenseHasUsers = await this.expenseHasUsersRepo.find({
            where: { expenseId },
            relations: ['user'],
        });

        return expenseHasUsers.map(ehu => UserMapper.toUserBase(ehu.user));
    }

    async addUsersToExpense(expenseId: string, userIds: string[]): Promise<void> {
        if (!userIds?.length) return;

        const expenseHasUsers = userIds.map(userId =>
            this.expenseHasUsersRepo.create({
                id: uuidv4(),
                expenseId,
                userId,
                createdAt: new Date(),
                updatedAt: new Date(),
            }),
        );

        await this.expenseHasUsersRepo.save(expenseHasUsers);
    }

    async deleteByExpenseId(expenseId: string): Promise<void> {
        await this.expenseHasUsersRepo.delete({ expenseId });
    }

    async updateUsersForExpense(expenseId: string, userIds: string[]): Promise<void> {
        await this.deleteByExpenseId(expenseId);

        if (userIds.length > 0) {
            await this.expenseHasUsersRepo.insert(
                userIds.map(userId => ({
                    id: uuidv4(),
                    expenseId,
                    userId,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                }))
            );
        }
    }
}
