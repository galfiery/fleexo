import { z } from 'zod';

/**
 * RevenueCat webhook body. Server-only: the app never sends it. Lenient on
 * purpose: RevenueCat sends more fields than these, adds new ones over time
 * and sends null for those that don't apply, so unknown keys are kept (the
 * event is stored as received in `webhook_events.payload`) and every field
 * but `type` may be missing or null. Only a field of the wrong type is
 * rejected. See
 * https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields
 */
const text = z.string().nullish();
/** A point in time, in ms since epoch. */
const timestampMs = z.number().nullish();
/** A money amount, in the event's `currency`. */
const money = z.number().nullish();
const texts = z.array(z.string()).nullish();

export const revenueCatEventSchema = z.looseObject({
  /** RevenueCat's own id for this delivery: the key used to dedupe retries
   * in the `webhook_events` ledger. When absent, the event is processed but
   * can't be deduped. */
  id: text,
  /** One of RevenueCatEventType, or a type the backend doesn't act on. */
  type: z.string(),
  /** RevenueCat's app_user_id. Our internal user id only once the client
   * has called Purchases.logIn(user.id); before that (anonymous purchases,
   * sandbox/dashboard test events) it is a `$RCAnonymousID:...` string and
   * must NOT be written to `subscriptions.user_id` directly. See
   * SubscriptionsService.resolveInternalUserId. */
  app_user_id: text,
  original_app_user_id: text,
  product_id: text,
  entitlement_ids: texts,
  store: text,
  environment: text,
  /** When RevenueCat generated this event, in ms since epoch: used to
   * ignore an event that arrives after a newer one was already applied. */
  event_timestamp_ms: timestampMs,
  purchased_at_ms: timestampMs,
  expiration_at_ms: timestampMs,
  original_transaction_id: text,
  transferred_to: texts,
  /** Amount charged, in `currency`. Missing for some event types (e.g.
   * EXPIRATION): unknown, not zero. */
  price: money,
  currency: text,
});

/** A body without `event` is answered 200 and logged, not processed. */
export const revenueCatWebhookSchema = z.looseObject({
  event: revenueCatEventSchema.optional(),
  api_version: text,
});

export type RevenueCatWebhookEvent = z.infer<typeof revenueCatEventSchema>;
export type RevenueCatWebhookPayload = z.infer<typeof revenueCatWebhookSchema>;
