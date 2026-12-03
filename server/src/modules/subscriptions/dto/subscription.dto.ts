export enum BillingPeriod {
    MONTHLY = 'monthly',
    YEARLY = 'yearly',
}

export class SubscriptionDetail {
    id?: string;
    userId: string;
    planId: string;
    status: string;
    /** Derived from (currentPeriodEnd - startedAt); null when it can't be
     * classified as monthly (~30 days) or yearly (~365 days) — e.g. no
     * period data yet, or a billing interval this app doesn't offer. */
    billingPeriod: BillingPeriod | null;
    /** Amount charged for the current period, as reported by the store via
     * the RevenueCat webhook. Null for rows created before this field
     * existed, or for a subscription granted manually without a real
     * store transaction. */
    price: number | null;
    currency: string | null;
    startedAt: Date;
    canceledAt: Date | undefined;
    currentPeriodEnd: Date;
    paymentProvider: string;
    providerSubId: string;
    createdAt: Date;
    updatedAt: Date;
}

export enum SubscriptionPlan {
    STANDARD = 'STANDARD',
    PREMIUM = 'PREMIUM',
};

export enum SubscriptionStatus {
    ACTIVE = 'active',
    CANCELED = 'canceled',
    EXPIRED = 'expired',
}

/**
 * Lifecycle of one row in the `webhook_events` ledger (see WebhookEvent
 * entity). RECEIVED and FAILED are the only retryable states — a redelivery
 * of an event still in one of those gets reprocessed instead of skipped;
 * every other status is terminal and makes a redelivery a no-op.
 */
export enum WebhookEventStatus {
    /** Claimed via the (provider, provider_event_id) unique key; processing
     * hasn't finished yet — either still in flight or the process died
     * mid-way. A redelivery of the same event id is safe to reprocess. */
    RECEIVED = 'received',
    /** Successfully applied to `subscriptions`. */
    PROCESSED = 'processed',
    /** Understood but deliberately not applied — an event type we don't act
     * on, or one older than the last event already applied to that user's
     * row (out-of-order). */
    IGNORED = 'ignored',
    /** `app_user_id` (and `original_app_user_id`) couldn't be resolved to a
     * real internal user — recorded with the raw payload for later manual
     * recovery, never written to `subscriptions.user_id`. */
    UNRESOLVED = 'unresolved',
    /** Processing raised an error (e.g. a transient DB failure). Retryable —
     * RevenueCat's own retry, or a manual replay, can pick this back up. */
    FAILED = 'failed',
}

/**
 * The RevenueCat event types we act on. RevenueCat sends more event types
 * than this (see https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields),
 * anything not listed here is stored idempotently but otherwise ignored.
 */
export enum RevenueCatEventType {
    INITIAL_PURCHASE = 'INITIAL_PURCHASE',
    RENEWAL = 'RENEWAL',
    PRODUCT_CHANGE = 'PRODUCT_CHANGE',
    UNCANCELLATION = 'UNCANCELLATION',
    SUBSCRIPTION_EXTENDED = 'SUBSCRIPTION_EXTENDED',
    SUBSCRIPTION_PAUSED = 'SUBSCRIPTION_PAUSED',
    CANCELLATION = 'CANCELLATION',
    EXPIRATION = 'EXPIRATION',
    BILLING_ISSUE = 'BILLING_ISSUE',
    TRANSFER = 'TRANSFER',
}

/**
 * Minimal shape of a RevenueCat webhook payload — only the fields the
 * backend relies on. RevenueCat's real payload carries many more fields;
 * everything else is ignored rather than rejected so new fields RevenueCat
 * adds later can't break the webhook.
 */
export interface RevenueCatWebhookEvent {
    /** RevenueCat's own id for this specific event delivery — the key used
     * to dedupe retries in the `webhook_events` ledger. Optional here only
     * defensively (a payload RevenueCat has never actually sent without it);
     * when absent, the event is processed but can't be deduped. */
    id?: string;
    type: RevenueCatEventType | string;
    /** RevenueCat's app_user_id. Only trustworthy as our internal user id
     * once the client has called Purchases.logIn(user.id) — before that
     * (anonymous purchases, sandbox/dashboard test events) this is a
     * `$RCAnonymousID:...` string and must NOT be written to
     * `subscriptions.user_id` directly. See
     * SubscriptionsService.resolveInternalUserId. */
    app_user_id: string;
    original_app_user_id?: string;
    product_id: string;
    entitlement_ids?: string[];
    store?: string;
    environment?: string;
    /** When RevenueCat generated this event, in ms since epoch — used to
     * detect and ignore an event that arrives after a newer one has already
     * been applied (out-of-order delivery isn't guaranteed not to happen). */
    event_timestamp_ms?: number;
    purchased_at_ms?: number;
    expiration_at_ms?: number;
    original_transaction_id?: string;
    transferred_to?: string[];
    /** Amount charged for this transaction, in `currency`. RevenueCat omits
     * this for some event types (e.g. EXPIRATION) — treated as "unknown",
     * not zero, when absent. */
    price?: number;
    currency?: string;
}

export interface RevenueCatWebhookPayload {
    event: RevenueCatWebhookEvent;
    api_version?: string;
}
