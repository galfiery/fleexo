import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { Subscription } from './entities/subscription.entity';
import { WebhookEvent } from './entities/webhook-event.entity';
import type { RevenueCatWebhookEvent } from './dto/revenuecat-webhook.schema';
import type { ValidationErrorItem } from '../../common/zod-validation.pipe';
import {
  BillingPeriod,
  RevenueCatEventType,
  SubscriptionDetail,
  SubscriptionPlan,
  SubscriptionStatus,
  WebhookEventStatus,
} from './dto/subscription.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/dto/notification.dto';
import { UsersService } from '../users/users.service';

/** Mirrors the identical helper in recurring-transactions.service.ts — MySQL's
 * duplicate-key error, however TypeORM happens to have wrapped it. */
function isDuplicateKeyError(err: unknown): boolean {
  const e = err as { code?: unknown; driverError?: { code?: unknown } } | null;
  return e?.code === 'ER_DUP_ENTRY' || e?.driverError?.code === 'ER_DUP_ENTRY';
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A text field of an unvalidated event, trimmed and cut to its column. */
const stringField = (
  event: Record<string, unknown> | null,
  key: string,
  maxLength: number,
): string | null => {
  const value = event?.[key];
  if (typeof value !== 'string') return null;
  return value.trim().slice(0, maxLength) || null;
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const MONTHLY_RANGE_DAYS = [25, 45] as const;
const YEARLY_RANGE_DAYS = [300, 400] as const;

/** Must match both the RevenueCat dashboard entitlement identifier and the
 * frontend's PurchasesService.PREMIUM_ENTITLEMENT_ID. */
const PREMIUM_ENTITLEMENT_ID = 'premium';

interface RevenueCatEntitlement {
  expires_date: string | null;
  product_identifier: string;
  purchase_date: string;
}

interface RevenueCatSubscriptionInfo {
  expires_date: string | null;
  purchase_date: string;
  store: string;
  is_sandbox: boolean;
}

interface RevenueCatSubscriberResponse {
  subscriber: {
    entitlements: Record<string, RevenueCatEntitlement>;
    subscriptions: Record<string, RevenueCatSubscriptionInfo>;
  };
}

/** A non-2xx answer from the RevenueCat REST API, with its body for the logs. */
class RevenueCatHttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    super(`RevenueCat responded with status ${status}`);
  }
}

/**
 * Classifies the current billing interval from the length of the active
 * period, rather than trying to parse it out of the store product id
 * (whose naming we don't control and RevenueCat's webhook doesn't expose
 * directly). `startedAt` here is "start of the current period" — it's
 * re-stamped from `purchased_at_ms` on every event, renewals included — so
 * this stays accurate across renewals and plan switches, not just at
 * first purchase.
 */
export function classifyBillingPeriod(
  startedAt: Date | null,
  currentPeriodEnd: Date | null,
): BillingPeriod | null {
  if (!startedAt || !currentPeriodEnd) return null;

  const days = (currentPeriodEnd.getTime() - startedAt.getTime()) / MS_PER_DAY;
  if (days >= MONTHLY_RANGE_DAYS[0] && days <= MONTHLY_RANGE_DAYS[1])
    return BillingPeriod.MONTHLY;
  if (days >= YEARLY_RANGE_DAYS[0] && days <= YEARLY_RANGE_DAYS[1])
    return BillingPeriod.YEARLY;
  return null;
}

/** RevenueCat event types that grant/renew access to the entitlement. */
const ACTIVE_EVENT_TYPES = new Set<string>([
  RevenueCatEventType.INITIAL_PURCHASE,
  RevenueCatEventType.RENEWAL,
  RevenueCatEventType.PRODUCT_CHANGE,
  RevenueCatEventType.UNCANCELLATION,
  RevenueCatEventType.SUBSCRIPTION_EXTENDED,
]);

/** Auto-renew was turned off, but the user keeps access until period end. */
const CANCELED_EVENT_TYPES = new Set<string>([
  RevenueCatEventType.CANCELLATION,
  RevenueCatEventType.SUBSCRIPTION_PAUSED,
]);

const EXPIRED_EVENT_TYPES = new Set<string>([RevenueCatEventType.EXPIRATION]);

/** Our user ids are UUIDs; RevenueCat anonymous ids are not. */
const internalUserId = z.uuid();

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionsRepository: Repository<Subscription>,
    @InjectRepository(WebhookEvent)
    private readonly webhookEventsRepository: Repository<WebhookEvent>,
    private readonly notificationsService: NotificationsService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Applies a RevenueCat webhook event to our local mirror of the user's
   * subscription. `event.app_user_id` is only trustworthy as our internal
   * user id once the client has called Purchases.logIn(user.id) (see
   * PurchasesSync on the frontend) — before that (anonymous purchases,
   * sandbox/dashboard test events) RevenueCat sends its own
   * `$RCAnonymousID:...` identity instead, which must never reach
   * `subscriptions.user_id`. See resolveInternalUserId.
   *
   * Every delivery is first claimed against the `webhook_events` ledger
   * (keyed on RevenueCat's own event id) so a retried/duplicated delivery
   * is a no-op rather than reprocessed, and so an event that can't be
   * resolved to a user — or that fails for some other reason — is
   * recorded for later recovery instead of just vanishing into a log
   * line.
   */
  async handleWebhookEvent(event: RevenueCatWebhookEvent): Promise<void> {
    const providerEventId = event.id?.trim() || null;
    const rawAppUserId = event.app_user_id?.trim() || null;

    let ledgerId: string | null = null;
    if (providerEventId) {
      const claim = await this.claimWebhookEvent(
        providerEventId,
        event,
        rawAppUserId,
      );
      if (!claim.shouldProcess) {
        this.logger.log(
          `Skipping already-handled RevenueCat webhook delivery (event_id=${providerEventId}, type=${event.type}, previous_status=${claim.previousStatus})`,
        );
        return;
      }
      ledgerId = claim.ledgerId;
    } else {
      // Real RevenueCat deliveries always carry an id; only a
      // malformed/synthetic payload wouldn't. Still processed —
      // rejecting it outright would be exactly the kind of "hide the
      // problem" behavior we're trying to avoid — just without
      // duplicate-delivery protection.
      this.logger.warn(
        `RevenueCat webhook event has no id — processing without idempotency protection (type=${event.type})`,
      );
    }

    let resolvedUserId: string | null = null;

    try {
      resolvedUserId = await this.resolveInternalUserId(event);
      if (!resolvedUserId) {
        if (ledgerId) {
          await this.finalizeWebhookEvent(
            ledgerId,
            WebhookEventStatus.UNRESOLVED,
            null,
            'app_user_id (and original_app_user_id) did not resolve to a known internal user',
          );
        }
        this.logger.warn(
          `RevenueCat webhook could not be associated with an internal user (event_id=${providerEventId ?? 'n/a'}, type=${event.type})`,
        );
        return;
      }

      const status = this.resolveStatus(event.type);
      if (!status) {
        if (ledgerId)
          await this.finalizeWebhookEvent(
            ledgerId,
            WebhookEventStatus.IGNORED,
            resolvedUserId,
            null,
          );
        this.logger.log(
          `Ignoring unhandled RevenueCat event type: ${event.type}`,
        );
        return;
      }

      const existing = await this.subscriptionsRepository.findOne({
        where: { userId: resolvedUserId },
      });

      // RevenueCat doesn't guarantee in-order delivery — without this
      // guard, a delayed retry of an older event could overwrite state
      // a newer event already applied.
      const eventOccurredAt = event.event_timestamp_ms
        ? new Date(event.event_timestamp_ms)
        : new Date();
      if (
        existing?.lastEventAt &&
        existing.lastEventAt.getTime() > eventOccurredAt.getTime()
      ) {
        if (ledgerId) {
          await this.finalizeWebhookEvent(
            ledgerId,
            WebhookEventStatus.IGNORED,
            resolvedUserId,
            'stale/out-of-order relative to the last event already applied to this subscription',
          );
        }
        this.logger.log(
          `Ignoring stale/out-of-order RevenueCat event (event_id=${providerEventId ?? 'n/a'}, type=${event.type}, userId=${resolvedUserId})`,
        );
        return;
      }

      // started_at, current_period_end and provider_sub_id are NOT NULL in
      // the actual schema (predates the Subscription entity's nullable:
      // true, which was aspirational — see the original subscriptions
      // migration). Every event type that reaches here in practice always
      // carries these, so the fallbacks below only matter for a
      // pathological event RevenueCat doesn't normally send — but a
      // fallback of `null` would just crash the webhook (and have
      // RevenueCat retry it forever) instead of degrading gracefully.
      const startedAt = event.purchased_at_ms
        ? new Date(event.purchased_at_ms)
        : (existing?.startedAt ?? new Date());
      const currentPeriodEnd = event.expiration_at_ms
        ? new Date(event.expiration_at_ms)
        : (existing?.currentPeriodEnd ?? this.farFutureFallback());
      const canceledAt =
        status === SubscriptionStatus.CANCELED
          ? new Date()
          : status === SubscriptionStatus.ACTIVE
            ? null
            : (existing?.canceledAt ?? null);

      const record: Partial<Subscription> = {
        userId: resolvedUserId,
        // Missing on some event types: keep the plan already stored.
        planId: event.product_id ?? existing?.planId,
        status,
        paymentProvider: 'revenuecat',
        providerSubId:
          event.original_transaction_id ??
          existing?.providerSubId ??
          `revenuecat-${resolvedUserId}`,
        providerAppUserId: rawAppUserId ?? existing?.providerAppUserId ?? null,
        store: event.store ?? existing?.store ?? null,
        environment: event.environment ?? existing?.environment ?? null,
        billingPeriod: classifyBillingPeriod(startedAt, currentPeriodEnd),
        // RevenueCat omits price/currency on some event types (e.g.
        // EXPIRATION) — keep the last known value rather than wiping it.
        price: event.price ?? existing?.price ?? null,
        currency: event.currency ?? existing?.currency ?? null,
        startedAt,
        currentPeriodEnd,
        canceledAt,
        lastEventAt: eventOccurredAt,
      };

      await this.upsertSubscriptionRow(resolvedUserId, existing, record);

      if (ledgerId)
        await this.finalizeWebhookEvent(
          ledgerId,
          WebhookEventStatus.PROCESSED,
          resolvedUserId,
          null,
        );
    } catch (error) {
      // Without this, a transient DB failure fails as a bare
      // unhandled 500 with nothing identifying which event or user it
      // was for. This is a genuine processing failure (not a
      // business-logic "we understood but can't act on this" case —
      // those return normally above), so it's still rethrown below:
      // RevenueCat should retry it later, and the ledger row (left as
      // FAILED, a retryable state) lets a redelivery actually
      // reprocess it instead of being skipped as a duplicate.
      this.logger.error(
        `Failed to process RevenueCat webhook event (event_id=${providerEventId ?? 'n/a'}, type=${event.type}, product_id=${event.product_id})`,
        error instanceof Error ? error.stack : String(error),
      );
      if (ledgerId) {
        try {
          await this.finalizeWebhookEvent(
            ledgerId,
            WebhookEventStatus.FAILED,
            resolvedUserId,
            error instanceof Error ? error.message : String(error),
          );
        } catch (ledgerError) {
          this.logger.error(
            `Also failed to record failure status in webhook_events for event_id=${providerEventId ?? 'n/a'}`,
            ledgerError instanceof Error
              ? ledgerError.stack
              : String(ledgerError),
          );
        }
      }
      throw error;
    }

    // Only a genuinely new purchase — not a renewal, reactivation, or
    // any other event that happens to resolve to ACTIVE — should
    // trigger the "welcome to Premium" notification. This is a
    // best-effort side effect: the subscription row above is already
    // saved by this point, so a failure here must never turn an
    // otherwise-successful webhook into a 500 that RevenueCat then
    // retries (which would also incorrectly get skipped as a duplicate
    // next time, since the ledger row above is already PROCESSED).
    if (event.type === (RevenueCatEventType.INITIAL_PURCHASE as string)) {
      try {
        await this.notificationsService.create(
          resolvedUserId,
          NotificationType.PREMIUM_ACTIVATED,
        );
      } catch (error) {
        this.logger.error(
          `Failed to create PREMIUM_ACTIVATED notification for userId=${resolvedUserId} (event.type=${event.type})`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }

  /**
   * Maps a RevenueCat identity to our internal user id. Only
   * `app_user_id`/`original_app_user_id` values that are themselves valid
   * UUIDs *and* belong to a real, existing user are trusted — this is
   * what stops a RevenueCat `$RCAnonymousID:...` (or any other unexpected
   * string) from ever reaching `subscriptions.user_id`. Returns null when
   * neither resolves; the caller records that to the webhook_events
   * ledger instead of writing anything to `subscriptions`.
   */
  private async resolveInternalUserId(
    event: RevenueCatWebhookEvent,
  ): Promise<string | null> {
    const candidates = [event.app_user_id, event.original_app_user_id].filter(
      (id): id is string => !!id && internalUserId.safeParse(id).success,
    );

    for (const candidate of candidates) {
      const user = await this.usersService.findById(candidate);
      if (user) return user.id;
    }

    return null;
  }

  /**
   * Records a webhook delivery that didn't match revenueCatWebhookSchema,
   * so it is never processed but isn't lost either: stored as INVALID with
   * the raw event and the validation errors, for a manual replay. Without
   * an event id there is no key to store it under, so it is only logged.
   * A delivery whose id is already in the ledger is left as it is.
   */
  async recordInvalidWebhook(
    body: unknown,
    errors: ValidationErrorItem[],
  ): Promise<void> {
    const errorMessage = errors
      .map(({ path, message }) => `${path || '(body)'}: ${message}`)
      .join('; ');
    const event = isRecord(body) && isRecord(body.event) ? body.event : null;
    const providerEventId = stringField(event, 'id', 255);

    if (!providerEventId) {
      this.logger.error(
        `Invalid RevenueCat webhook body without an event id, not recorded: ${errorMessage}`,
      );
      return;
    }

    this.logger.error(
      `Invalid RevenueCat webhook body, recorded as ${WebhookEventStatus.INVALID} (event_id=${providerEventId}): ${errorMessage}`,
    );
    try {
      await this.webhookEventsRepository.save(
        this.webhookEventsRepository.create({
          id: uuidv4(),
          provider: 'revenuecat',
          providerEventId,
          eventType: stringField(event, 'type', 100) ?? 'unknown',
          rawAppUserId: stringField(event, 'app_user_id', 255),
          userId: null,
          status: WebhookEventStatus.INVALID,
          errorMessage,
          payload: event,
          createdAt: new Date(),
          processedAt: new Date(),
        }),
      );
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }
  }

  /**
   * Atomically claims a webhook delivery for processing, keyed on
   * RevenueCat's own event id (unique with `provider` in the DB). A brand
   * new event id inserts a RECEIVED row and proceeds; an id already seen
   * either resumes processing (if the previous attempt never reached a
   * terminal state — RECEIVED or FAILED) or is reported as a no-op
   * duplicate.
   */
  private async claimWebhookEvent(
    providerEventId: string,
    event: RevenueCatWebhookEvent,
    rawAppUserId: string | null,
  ): Promise<{
    shouldProcess: boolean;
    ledgerId: string;
    previousStatus?: string;
  }> {
    const id = uuidv4();

    try {
      await this.webhookEventsRepository.save(
        this.webhookEventsRepository.create({
          id,
          provider: 'revenuecat',
          providerEventId,
          eventType: event.type,
          rawAppUserId,
          userId: null,
          status: WebhookEventStatus.RECEIVED,
          payload: event as unknown as Record<string, unknown>,
          createdAt: new Date(),
          processedAt: null,
        }),
      );
      return { shouldProcess: true, ledgerId: id };
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;

      const existingRow = await this.webhookEventsRepository.findOne({
        where: { provider: 'revenuecat', providerEventId },
      });
      // The unique constraint on (provider, provider_event_id) just
      // fired, so this row must exist — but don't silently swallow the
      // (in practice impossible) case where it doesn't, since that
      // would mean skipping a real, unprocessed event.
      if (!existingRow) throw error;

      const retryable =
        existingRow.status === WebhookEventStatus.RECEIVED ||
        existingRow.status === WebhookEventStatus.FAILED;
      return {
        shouldProcess: retryable,
        ledgerId: existingRow.id,
        previousStatus: existingRow.status,
      };
    }
  }

  private async finalizeWebhookEvent(
    ledgerId: string,
    status: WebhookEventStatus,
    userId: string | null,
    errorMessage: string | null,
  ): Promise<void> {
    await this.webhookEventsRepository.update(
      { id: ledgerId },
      { status, userId, errorMessage, processedAt: new Date() },
    );
  }

  /**
   * Creates or updates the one `subscriptions` row for `userId`, safe
   * against a concurrent webhook delivery for the same user racing this
   * one: `user_id` is UNIQUE, so if both see no existing row and both try
   * to insert, exactly one insert wins and the loser falls back to
   * updating the row the winner just created, instead of surfacing a
   * spurious failure for a webhook that actually succeeded.
   */
  private async upsertSubscriptionRow(
    userId: string,
    existing: Subscription | null,
    record: Partial<Subscription>,
  ): Promise<void> {
    // created_at/updated_at have no DB-side default (none of this
    // schema's tables do — see e.g. auth.service.ts explicitly setting
    // createdAt on user creation), so @CreateDateColumn/@UpdateDateColumn
    // can't be left to populate themselves: .save() would emit a bare
    // `DEFAULT` in the INSERT with nothing for MySQL to substitute, and
    // .update() doesn't touch @UpdateDateColumn at all, so a renewal
    // would silently never bump updated_at.
    if (existing) {
      await this.subscriptionsRepository.update(
        { id: existing.id },
        { ...record, updatedAt: new Date() },
      );
      return;
    }

    try {
      await this.subscriptionsRepository.save(
        this.subscriptionsRepository.create({
          ...record,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;

      const winner = await this.subscriptionsRepository.findOne({
        where: { userId },
      });
      if (!winner) throw error;
      await this.subscriptionsRepository.update(
        { id: winner.id },
        { ...record, updatedAt: new Date() },
      );
    }
  }

  /** Resolves the plan a user currently has access to. */
  async getCurrentPlan(userId: string): Promise<SubscriptionPlan> {
    const subscription = await this.subscriptionsRepository.findOne({
      where: { userId },
    });
    return this.isEntitled(subscription)
      ? SubscriptionPlan.PREMIUM
      : SubscriptionPlan.STANDARD;
  }

  /**
   * Self-healing fallback for when our local mirror disagrees with
   * RevenueCat's own record of the entitlement — e.g. a webhook event was
   * never delivered (misconfigured endpoint, an outage, a subscription
   * that predates this table entirely). Rather than gating every
   * category/wallet check behind a live RevenueCat call (slow, and
   * unnecessary once the webhook has already caught up), this is called
   * on demand by the client when its on-device RevenueCat SDK reports the
   * entitlement is active but `/subscriptions/me` still says Standard.
   *
   * This never trusts the client's claim directly — it looks the userId
   * up against RevenueCat's REST API itself, so a client can't spoof
   * Premium for its own account this way. It also never *revokes* access:
   * an inactive/missing entitlement here just leaves the local mirror
   * alone, since the webhook (or its EXPIRATION event) is the source of
   * truth for taking access away.
   */
  async reconcileWithRevenueCat(userId: string): Promise<SubscriptionPlan> {
    this.logger.log(`[reconcile] start userId=${userId}`);

    const apiKey = this.configService.get<string>('REVENUECAT_SECRET_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        `[reconcile] REVENUECAT_SECRET_API_KEY is not configured — skipping RevenueCat lookup for userId=${userId}, falling back to local mirror`,
      );
      return this.getCurrentPlan(userId);
    }
    // Never log the key itself — only enough to confirm *something* is
    // configured, and to catch the "public key pasted here by mistake"
    // class of misconfiguration (secret keys start with sk_).
    this.logger.log(
      `[reconcile] REVENUECAT_SECRET_API_KEY is configured (prefix=${apiKey.slice(0, 3)}..., length=${apiKey.length}) for userId=${userId}`,
    );

    try {
      const url = `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`;
      this.logger.log(`[reconcile] calling RevenueCat GET ${url}`);

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!response.ok) {
        throw new RevenueCatHttpError(response.status, await response.text());
      }
      const data = (await response.json()) as RevenueCatSubscriberResponse;
      this.logger.log(
        `[reconcile] RevenueCat responded status=${response.status} userId=${userId}`,
      );

      const entitlement =
        data.subscriber?.entitlements?.[PREMIUM_ENTITLEMENT_ID];
      this.logger.log(
        `[reconcile] entitlement lookup userId=${userId} found=${!!entitlement} expires_date=${entitlement?.expires_date ?? 'n/a'} product_identifier=${entitlement?.product_identifier ?? 'n/a'}`,
      );

      const isActive =
        !!entitlement &&
        (entitlement.expires_date === null ||
          new Date(entitlement.expires_date).getTime() > Date.now());
      this.logger.log(`[reconcile] isActive=${isActive} userId=${userId}`);

      if (isActive) {
        const subscriptionInfo =
          data.subscriber.subscriptions?.[entitlement.product_identifier];
        this.logger.log(
          `[reconcile] upserting local subscription row userId=${userId} planId=${entitlement.product_identifier} store=${subscriptionInfo?.store ?? 'n/a'}`,
        );
        await this.upsertActiveFromRevenueCat(userId, {
          planId: entitlement.product_identifier,
          startedAt: new Date(
            subscriptionInfo?.purchase_date ?? entitlement.purchase_date,
          ),
          currentPeriodEnd: entitlement.expires_date
            ? new Date(entitlement.expires_date)
            : null,
          store: subscriptionInfo?.store ?? null,
          environment: subscriptionInfo?.is_sandbox ? 'SANDBOX' : 'PRODUCTION',
        });
        this.logger.log(`[reconcile] upsert complete userId=${userId}`);
      } else {
        this.logger.log(
          `[reconcile] no active premium entitlement reported by RevenueCat — leaving local mirror unchanged userId=${userId}`,
        );
      }
    } catch (error) {
      // Best-effort: if RevenueCat's API is unreachable or the user
      // isn't known to it yet, just fall back to the local mirror
      // rather than surfacing this as an error to the caller. Logging
      // the HTTP status + response body here is what distinguishes a
      // bad/scope-limited key (401/403, with a body explaining why)
      // from a userId RevenueCat has simply never seen (404).
      // fetch rejects with a TypeError when no response arrives at all.
      const isHttpError = error instanceof RevenueCatHttpError;
      const status = isHttpError
        ? error.status
        : error instanceof TypeError
          ? 'no-response'
          : 'n/a';
      this.logger.warn(
        `[reconcile] RevenueCat call failed for userId=${userId} status=${status}`,
        isHttpError
          ? error.body
          : error instanceof Error
            ? error.message
            : String(error),
      );
    }

    const plan = await this.getCurrentPlan(userId);
    this.logger.log(`[reconcile] end userId=${userId} resolvedPlan=${plan}`);
    return plan;
  }

  private async upsertActiveFromRevenueCat(
    userId: string,
    params: {
      planId: string;
      startedAt: Date | null;
      currentPeriodEnd: Date | null;
      store: string | null;
      environment: string | null;
    },
  ): Promise<void> {
    const existing = await this.subscriptionsRepository.findOne({
      where: { userId },
    });

    // Same NOT NULL reality as handleWebhookEvent above — this is the
    // "no existing row at all" path this method exists for, so these
    // fallbacks are the common case here, not an edge case.
    const startedAt = params.startedAt ?? existing?.startedAt ?? new Date();
    const currentPeriodEnd =
      params.currentPeriodEnd ??
      existing?.currentPeriodEnd ??
      this.farFutureFallback();

    // userId here always comes from the JWT-authenticated caller (see
    // SubscriptionsController.reconcile / @CurrentUser()), never from a
    // provider payload — no identity resolution needed on this path.
    const record: Partial<Subscription> = {
      userId,
      planId: params.planId,
      status: SubscriptionStatus.ACTIVE,
      paymentProvider: 'revenuecat',
      providerSubId: existing?.providerSubId ?? `reconciled-${userId}`,
      providerAppUserId: existing?.providerAppUserId ?? null,
      store: params.store ?? existing?.store ?? null,
      environment: params.environment ?? existing?.environment ?? null,
      billingPeriod: classifyBillingPeriod(startedAt, currentPeriodEnd),
      price: existing?.price ?? null,
      currency: existing?.currency ?? null,
      startedAt,
      currentPeriodEnd,
      canceledAt: null,
    };

    try {
      await this.upsertSubscriptionRow(userId, existing, record);
    } catch (error) {
      this.logger.error(
        `Failed to upsert reconciled subscription for userId=${userId} (planId=${params.planId})`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async getSubscriptionDetail(
    userId: string,
  ): Promise<SubscriptionDetail | null> {
    const subscription = await this.subscriptionsRepository.findOne({
      where: { userId },
    });
    if (!subscription) return null;

    return {
      id: subscription.id,
      userId: subscription.userId,
      planId: subscription.planId,
      status: subscription.status,
      billingPeriod:
        subscription.billingPeriod ??
        classifyBillingPeriod(
          subscription.startedAt,
          subscription.currentPeriodEnd,
        ),
      price: subscription.price,
      currency: subscription.currency,
      startedAt: subscription.startedAt,
      canceledAt: subscription.canceledAt ?? undefined,
      currentPeriodEnd: subscription.currentPeriodEnd,
      paymentProvider: subscription.paymentProvider,
      providerSubId: subscription.providerSubId,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt,
    };
  }

  /**
   * A CANCELED subscription (auto-renew off) still grants access until
   * `currentPeriodEnd`. An EXPIRED one — or one past its period end —
   * never does, regardless of the stored status label.
   */
  private isEntitled(subscription: Subscription | null): boolean {
    if (!subscription) return false;
    if (subscription.status === SubscriptionStatus.EXPIRED) return false;
    if (!subscription.currentPeriodEnd)
      return subscription.status === SubscriptionStatus.ACTIVE;

    return subscription.currentPeriodEnd.getTime() > Date.now();
  }

  /** A concrete stand-in for "no real expiry" (e.g. a lifetime RevenueCat
   * entitlement) — current_period_end is NOT NULL in the actual schema, so
   * this can't just be left null. */
  private farFutureFallback(): Date {
    const tenYears = 10 * 365 * MS_PER_DAY;
    return new Date(Date.now() + tenYears);
  }

  private resolveStatus(eventType: string): SubscriptionStatus | null {
    if (ACTIVE_EVENT_TYPES.has(eventType)) return SubscriptionStatus.ACTIVE;
    if (CANCELED_EVENT_TYPES.has(eventType)) return SubscriptionStatus.CANCELED;
    if (EXPIRED_EVENT_TYPES.has(eventType)) return SubscriptionStatus.EXPIRED;

    // BILLING_ISSUE, TRANSFER and anything else RevenueCat introduces
    // later: don't guess at a status change, just ignore it.
    return null;
  }
}
