// Mirrors Backend/fleexo-server/src/modules/subscriptions/dto/subscription.dto.ts
export enum SubscriptionPlan {
  STANDARD = "STANDARD",
  PREMIUM = "PREMIUM",
}

export enum BillingPeriod {
  MONTHLY = "monthly",
  YEARLY = "yearly",
}

export enum SubscriptionStatus {
  ACTIVE = "active",
  CANCELED = "canceled",
  EXPIRED = "expired",
}

export interface SubscriptionDetail {
  id?: string;
  userId: string;
  planId: string;
  status: string;
  billingPeriod: BillingPeriod | null;
  price: number | null;
  currency: string | null;
  startedAt: string;
  canceledAt?: string;
  currentPeriodEnd: string;
  paymentProvider: string;
  providerSubId: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionStatusResponse {
  plan: SubscriptionPlan;
  subscription: SubscriptionDetail | null;
}
