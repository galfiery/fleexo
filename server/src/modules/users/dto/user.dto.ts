import { CurrencyBase } from "src/modules/currencies/dto/currency.dto";
import { SubscriptionPlan } from "../../subscriptions/dto/subscription.dto";

export interface UserBase {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    alias?: string;
    currency: CurrencyBase;
}

export interface UserDetail {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    alias?: string;
    isActive: boolean;
    plan: SubscriptionPlan;
    currency: CurrencyBase;
    googleId: string | null;
    appleId: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export class UpdateAppVersionDto {
    appVersion: string;
}