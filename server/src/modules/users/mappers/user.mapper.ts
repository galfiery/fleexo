import { UserBase, UserDetail } from "../dto/user.dto";
import { User } from "../entities/users.entity";
import { SubscriptionPlan } from "../../subscriptions/dto/subscription.dto";

export class UserMapper {
    static toUserDetail(user: User, plan: SubscriptionPlan): UserDetail {
        return {
            id: user.id || '',
            firstName: user.firstName,
            lastName: user.lastName,
            createdAt: user.createdAt || new Date(),
            updatedAt: user.createdAt || new Date(),
            alias: user.alias,
            email: user.email,
            currency: user.currency,
            googleId: user.googleId ?? null,
            appleId: user.appleId ?? null,
            plan: plan || 'STANDARD',
            isActive: user.isActive || true,
        };
    }

    static toUserBase(user: User): UserBase {
        return {
            id: user.id || '',
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            alias: user.alias,
            currency: user.currency,
        };
    }
}