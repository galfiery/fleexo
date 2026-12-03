import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateUserSettingsDto } from './dto/user-settings.dto';
import { UsersService } from '../users/users.service';
import { DataSource, EntityManager } from 'typeorm';
import { UserSettings as UserSettingsDto } from './dto/user-settings.dto';
import { UserDetail } from '../users/dto/user.dto';
import { User } from '../users/entities/users.entity';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { SubscriptionPlan } from '../subscriptions/dto/subscription.dto';

@Injectable()
export class UserSettingsService {
    constructor(
        private readonly usersService: UsersService,
        private readonly dataSource: DataSource,
        private readonly subscriptionsService: SubscriptionsService,
    ) {}

    async getUserSettingsByUserId(userId: string): Promise<UserSettingsDto> {
        const user = await this.findUserOrFail(userId);

        return {
            id: '1',
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            alias: user.alias,
            currencyId: user.currencyId,
            weeklyBudget: 0,
            monthlyBudget: 0,
            yearlyBudget: 0,
        };
    }

    async updateUserSettingsByUserId(
        userId: string,
        payload: UpdateUserSettingsDto,
    ): Promise<UserDetail> {
        return this.dataSource.transaction(async (manager) => {
            const { firstName, lastName, alias, currencyId, ...settingsPayload } = payload;
            
            const hasProfileUpdates = this.hasProfileChanges({ firstName, lastName, alias, currencyId });

            if (hasProfileUpdates) {
                await this.usersService.updateProfile(userId, {
                    firstName,
                    lastName,
                    alias,
                    currencyId,
                });
            }

            const user = await this.findUserWithRelations(userId, manager);
            const plan = await this.subscriptionsService.getCurrentPlan(userId);

            return this.buildUserDetail(user, '1', plan);
        });
    }

    private async findUserOrFail(userId: string): Promise<User> {
        const user = await this.usersService.findById(userId);
        if (!user) {
            throw new NotFoundException(`User with ID ${userId} not found`);
        }
        return user;
    }

    public async findUserWithRelations(
        userId: string,
        manager?: EntityManager,
    ): Promise<User> {
        const repo = manager 
            ? manager.getRepository(User) 
            : this.dataSource.getRepository(User);

        const user = await repo
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.currency', 'currency')
            .where('user.id = :userId', { userId })
            .getOne();

        if (!user) {
            throw new NotFoundException(`User with ID ${userId} not found`);
        }

        return user;
    }

    private hasProfileChanges(profile: {
        firstName?: string;
        lastName?: string;
        alias?: string;
        currencyId?: string;
    }): boolean {
        return Object.values(profile).some(value => value !== undefined);
    }

    private buildUserDetail(
        user: User,
        settingsId: string,
        plan: SubscriptionPlan,
    ): UserDetail {
        return {
            id: settingsId,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            alias: user.alias,
            currency: user.currency,
            googleId: user.googleId,
            appleId: user.appleId,
            isActive: user.isActive,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            plan,
        };
    }
}