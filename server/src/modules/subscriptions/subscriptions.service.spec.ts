import { ConfigService } from '@nestjs/config';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { createService } from '../../testing/create-service';
import { SubscriptionsService } from './subscriptions.service';
import { Subscription } from './entities/subscription.entity';
import { WebhookEvent } from './entities/webhook-event.entity';
import type { RevenueCatWebhookEvent } from './dto/revenuecat-webhook.schema';
import {
  RevenueCatEventType,
  SubscriptionPlan,
  SubscriptionStatus,
  WebhookEventStatus,
} from './dto/subscription.dto';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const INTERNAL_USER_ID = '69ae7059-e6a6-4b4f-94dd-66dccc4e4b7a';
const OTHER_INTERNAL_USER_ID = 'a3c1f0d2-1111-4a2b-8c3d-000000000001';
const RC_ANONYMOUS_ID = '$RCAnonymousID:439b6566531d4a9182f1da3ce9829892';

describe('SubscriptionsService', () => {
  function buildService() {
    const subscriptionsRepository: any = {
      findOne: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue(undefined),
      save: jest.fn(async (x: any) => x),
      create: jest.fn((x: any) => x),
    };
    const webhookEventsRepository: any = {
      findOne: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue(undefined),
      save: jest.fn(async (x: any) => x),
      create: jest.fn((x: any) => x),
    };
    const notificationsService: any = {
      create: jest.fn().mockResolvedValue(undefined),
    };
    const usersService: any = {
      findById: jest.fn(async (id: string) =>
        id === INTERNAL_USER_ID ? { id: INTERNAL_USER_ID } : null,
      ),
    };
    const configService: any = { get: jest.fn().mockReturnValue(undefined) };

    const service = createService(SubscriptionsService, [
      [Subscription, subscriptionsRepository],
      [WebhookEvent, webhookEventsRepository],
      [NotificationsService, notificationsService],
      [UsersService, usersService],
      [ConfigService, configService],
    ]);

    return {
      service,
      subscriptionsRepository,
      webhookEventsRepository,
      notificationsService,
      usersService,
      configService,
    };
  }

  let fetchMock: jest.SpiedFunction<typeof fetch>;

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    jest.clearAllMocks();
    fetchMock.mockRestore();
  });

  describe('reconcileWithRevenueCat', () => {
    it('falls back to the local mirror without calling RevenueCat when no secret API key is configured', async () => {
      const { service, subscriptionsRepository, configService } =
        buildService();
      configService.get.mockReturnValue(undefined);
      subscriptionsRepository.findOne.mockResolvedValue(null);

      const plan = await service.reconcileWithRevenueCat(INTERNAL_USER_ID);

      expect(plan).toBe(SubscriptionPlan.STANDARD);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('self-heals the local mirror when RevenueCat reports an active entitlement the mirror missed', async () => {
      const { service, subscriptionsRepository, configService } =
        buildService();
      configService.get.mockReturnValue('secret-key');
      subscriptionsRepository.findOne
        .mockResolvedValueOnce(null) // lookup inside upsert
        .mockResolvedValueOnce({
          userId: INTERNAL_USER_ID,
          status: SubscriptionStatus.ACTIVE,
          currentPeriodEnd: new Date(Date.now() + 1000 * 60 * 60 * 24 * 20),
        }); // lookup inside the final getCurrentPlan

      fetchMock.mockResolvedValue(
        jsonResponse({
          subscriber: {
            entitlements: {
              premium: {
                expires_date: new Date(
                  Date.now() + 1000 * 60 * 60 * 24 * 20,
                ).toISOString(),
                product_identifier: 'monthly_premium',
                purchase_date: new Date().toISOString(),
              },
            },
            subscriptions: {
              monthly_premium: {
                expires_date: new Date(
                  Date.now() + 1000 * 60 * 60 * 24 * 20,
                ).toISOString(),
                purchase_date: new Date().toISOString(),
                store: 'app_store',
                is_sandbox: false,
              },
            },
          },
        }),
      );

      const plan = await service.reconcileWithRevenueCat(INTERNAL_USER_ID);

      expect(plan).toBe(SubscriptionPlan.PREMIUM);
      expect(subscriptionsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: INTERNAL_USER_ID,
          status: SubscriptionStatus.ACTIVE,
        }),
      );
    });

    it('leaves the local mirror untouched when RevenueCat has no active entitlement either', async () => {
      const { service, subscriptionsRepository, configService } =
        buildService();
      configService.get.mockReturnValue('secret-key');
      subscriptionsRepository.findOne.mockResolvedValue(null);

      fetchMock.mockResolvedValue(
        jsonResponse({ subscriber: { entitlements: {}, subscriptions: {} } }),
      );

      const plan = await service.reconcileWithRevenueCat(INTERNAL_USER_ID);

      expect(plan).toBe(SubscriptionPlan.STANDARD);
      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
      expect(subscriptionsRepository.update).not.toHaveBeenCalled();
    });

    it('falls back to the local mirror when the RevenueCat API call fails', async () => {
      const { service, subscriptionsRepository, configService } =
        buildService();
      configService.get.mockReturnValue('secret-key');
      subscriptionsRepository.findOne.mockResolvedValue(null);
      fetchMock.mockRejectedValue(new TypeError('fetch failed'));

      const plan = await service.reconcileWithRevenueCat(INTERNAL_USER_ID);

      expect(plan).toBe(SubscriptionPlan.STANDARD);
      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
    });

    it('falls back to the local mirror when RevenueCat answers with an error status', async () => {
      const { service, subscriptionsRepository, configService } =
        buildService();
      configService.get.mockReturnValue('secret-key');
      subscriptionsRepository.findOne.mockResolvedValue(null);
      fetchMock.mockResolvedValue(
        jsonResponse({ code: 7225, message: 'Invalid API key.' }, 401),
      );

      const plan = await service.reconcileWithRevenueCat(INTERNAL_USER_ID);

      expect(plan).toBe(SubscriptionPlan.STANDARD);
      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('recordInvalidWebhook', () => {
    const errors = [
      { path: 'event.price', code: 'invalid_type', message: 'Expected number' },
    ];

    it('records the event as invalid, with its raw payload and the errors', async () => {
      const { service, webhookEventsRepository, subscriptionsRepository } =
        buildService();
      const event = {
        id: ' evt-9 ',
        type: 'RENEWAL',
        app_user_id: INTERNAL_USER_ID,
        price: '2.99',
      };

      await service.recordInvalidWebhook({ event }, errors);

      expect(webhookEventsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          provider: 'revenuecat',
          providerEventId: 'evt-9',
          eventType: 'RENEWAL',
          rawAppUserId: INTERNAL_USER_ID,
          userId: null,
          status: WebhookEventStatus.INVALID,
          errorMessage: 'event.price: Expected number',
          payload: event,
        }),
      );
      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
    });

    it('stores an event without a usable type as "unknown"', async () => {
      const { service, webhookEventsRepository } = buildService();

      await service.recordInvalidWebhook({ event: { id: 'evt-9' } }, errors);

      expect(webhookEventsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'unknown', rawAppUserId: null }),
      );
    });

    it.each([
      ['an event without id', { event: { type: 'RENEWAL' } }],
      ['an event that is not an object', { event: 'RENEWAL' }],
      ['a body that is not an object', 'RENEWAL'],
    ])('only logs %s: there is no key to store it under', async (_c, body) => {
      const { service, webhookEventsRepository } = buildService();

      await service.recordInvalidWebhook(body, errors);

      expect(webhookEventsRepository.save).not.toHaveBeenCalled();
    });

    it('leaves a delivery already in the ledger as it is', async () => {
      const { service, webhookEventsRepository } = buildService();
      webhookEventsRepository.save.mockRejectedValue({ code: 'ER_DUP_ENTRY' });

      await expect(
        service.recordInvalidWebhook({ event: { id: 'evt-1' } }, errors),
      ).resolves.toBeUndefined();
    });

    it('lets any other database error through', async () => {
      const { service, webhookEventsRepository } = buildService();
      webhookEventsRepository.save.mockRejectedValue(new Error('db down'));

      await expect(
        service.recordInvalidWebhook({ event: { id: 'evt-1' } }, errors),
      ).rejects.toThrow('db down');
    });
  });

  describe('handleWebhookEvent', () => {
    function buildEvent(
      overrides: Partial<RevenueCatWebhookEvent> = {},
    ): RevenueCatWebhookEvent {
      return {
        id: 'evt-1',
        type: RevenueCatEventType.INITIAL_PURCHASE,
        app_user_id: INTERNAL_USER_ID,
        // A real RevenueCat product id, e.g. reverse-DNS style — longer
        // than the 36-char `char(36)` the live `plan_id` column used to
        // be, which made every real-world webhook insert fail.
        product_id: 'com.fleexoapp.subscription.premium.monthly.v2',
        purchased_at_ms: Date.now(),
        expiration_at_ms: Date.now() + 1000 * 60 * 60 * 24 * 30,
        event_timestamp_ms: Date.now(),
        original_transaction_id: 'txn-1',
        ...overrides,
      };
    }

    it('creates a new subscription row for a first-time purchase, storing the full product id as plan_id', async () => {
      const { service, subscriptionsRepository } = buildService();
      subscriptionsRepository.findOne.mockResolvedValue(null);

      await service.handleWebhookEvent(buildEvent());

      expect(subscriptionsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: INTERNAL_USER_ID,
          planId: 'com.fleexoapp.subscription.premium.monthly.v2',
          status: SubscriptionStatus.ACTIVE,
        }),
      );
    });

    it('sets createdAt/updatedAt explicitly on insert — this table has no DB-side default for either', async () => {
      const { service, subscriptionsRepository } = buildService();
      subscriptionsRepository.findOne.mockResolvedValue(null);

      await service.handleWebhookEvent(buildEvent());

      expect(subscriptionsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        }),
      );
    });

    it('sets updatedAt (but not createdAt) on a renewal of an existing row', async () => {
      const { service, subscriptionsRepository } = buildService();
      subscriptionsRepository.findOne.mockResolvedValue({
        id: 'existing-id',
        userId: INTERNAL_USER_ID,
        providerSubId: 'txn-1',
        providerAppUserId: INTERNAL_USER_ID,
        store: 'APP_STORE',
        environment: 'PRODUCTION',
        price: 3.99,
        currency: 'EUR',
        startedAt: new Date(),
        currentPeriodEnd: new Date(),
        canceledAt: null,
        lastEventAt: new Date(Date.now() - 1000 * 60),
      });

      await service.handleWebhookEvent(
        buildEvent({ id: 'evt-2', type: RevenueCatEventType.RENEWAL }),
      );

      expect(subscriptionsRepository.update).toHaveBeenCalledWith(
        { id: 'existing-id' },
        expect.objectContaining({ updatedAt: expect.any(Date) }),
      );
      const [, updatePayload] = subscriptionsRepository.update.mock.calls[0];
      expect(updatePayload.createdAt).toBeUndefined();
    });

    it('logs and rethrows instead of swallowing a failed insert (e.g. a constraint the payload violates)', async () => {
      const { service, subscriptionsRepository } = buildService();
      subscriptionsRepository.findOne.mockResolvedValue(null);
      const dbError = new Error("Data too long for column 'plan_id' at row 1");
      subscriptionsRepository.save.mockRejectedValue(dbError);
      const errorSpy = jest
        .spyOn((service as any).logger, 'error')
        .mockImplementation(() => undefined);

      await expect(service.handleWebhookEvent(buildEvent())).rejects.toThrow(
        dbError,
      );

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('evt-1'),
        expect.any(String),
      );
    });

    it('ignores events with no app_user_id without touching the subscriptions repository', async () => {
      const { service, subscriptionsRepository, webhookEventsRepository } =
        buildService();

      await service.handleWebhookEvent(buildEvent({ app_user_id: '' }));

      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
      expect(subscriptionsRepository.update).not.toHaveBeenCalled();
      expect(webhookEventsRepository.update).toHaveBeenCalledWith(
        { id: expect.any(String) },
        expect.objectContaining({ status: WebhookEventStatus.UNRESOLVED }),
      );
    });

    it('does not write a RevenueCat anonymous id into subscriptions.user_id', async () => {
      const {
        service,
        subscriptionsRepository,
        webhookEventsRepository,
        usersService,
      } = buildService();

      await service.handleWebhookEvent(
        buildEvent({ app_user_id: RC_ANONYMOUS_ID }),
      );

      expect(usersService.findById).not.toHaveBeenCalledWith(RC_ANONYMOUS_ID);
      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
      expect(subscriptionsRepository.update).not.toHaveBeenCalled();
      const [, updatePayload] = webhookEventsRepository.update.mock.calls[0];
      expect(updatePayload.status).toBe(WebhookEventStatus.UNRESOLVED);
      expect(updatePayload.userId).toBeNull();
    });

    it('falls back to original_app_user_id when app_user_id is anonymous but the account has since been identified', async () => {
      const { service, subscriptionsRepository, usersService } = buildService();
      subscriptionsRepository.findOne.mockResolvedValue(null);

      await service.handleWebhookEvent(
        buildEvent({
          app_user_id: RC_ANONYMOUS_ID,
          original_app_user_id: INTERNAL_USER_ID,
        }),
      );

      expect(usersService.findById).toHaveBeenCalledWith(INTERNAL_USER_ID);
      expect(subscriptionsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ userId: INTERNAL_USER_ID }),
      );
    });

    it('records unresolved when app_user_id is a well-formed UUID but matches no known user', async () => {
      const { service, subscriptionsRepository, webhookEventsRepository } =
        buildService();

      await service.handleWebhookEvent(
        buildEvent({ app_user_id: OTHER_INTERNAL_USER_ID }),
      );

      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
      const [, updatePayload] = webhookEventsRepository.update.mock.calls[0];
      expect(updatePayload.status).toBe(WebhookEventStatus.UNRESOLVED);
    });

    it('skips a redelivered event that already reached a terminal status, without touching subscriptions', async () => {
      const { service, subscriptionsRepository, webhookEventsRepository } =
        buildService();
      webhookEventsRepository.save.mockRejectedValue({ code: 'ER_DUP_ENTRY' });
      webhookEventsRepository.findOne.mockResolvedValue({
        id: 'ledger-1',
        status: WebhookEventStatus.PROCESSED,
      });

      await service.handleWebhookEvent(buildEvent());

      expect(subscriptionsRepository.findOne).not.toHaveBeenCalled();
      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
      expect(subscriptionsRepository.update).not.toHaveBeenCalled();
    });

    it('reprocesses a redelivered event whose previous attempt only reached FAILED', async () => {
      const { service, subscriptionsRepository, webhookEventsRepository } =
        buildService();
      webhookEventsRepository.save.mockRejectedValue({ code: 'ER_DUP_ENTRY' });
      webhookEventsRepository.findOne.mockResolvedValue({
        id: 'ledger-1',
        status: WebhookEventStatus.FAILED,
      });
      subscriptionsRepository.findOne.mockResolvedValue(null);

      await service.handleWebhookEvent(buildEvent());

      expect(subscriptionsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ userId: INTERNAL_USER_ID }),
      );
    });

    it('ignores a stale/out-of-order event older than the last event already applied', async () => {
      const { service, subscriptionsRepository, webhookEventsRepository } =
        buildService();
      const now = Date.now();
      subscriptionsRepository.findOne.mockResolvedValue({
        id: 'existing-id',
        userId: INTERNAL_USER_ID,
        lastEventAt: new Date(now),
      });

      await service.handleWebhookEvent(
        buildEvent({ event_timestamp_ms: now - 1000 * 60 * 60 }),
      );

      expect(subscriptionsRepository.update).not.toHaveBeenCalled();
      expect(subscriptionsRepository.save).not.toHaveBeenCalled();
      const [, updatePayload] = webhookEventsRepository.update.mock.calls[0];
      expect(updatePayload.status).toBe(WebhookEventStatus.IGNORED);
    });

    it('retries as an update when a concurrent delivery wins the insert race on user_id', async () => {
      const { service, subscriptionsRepository } = buildService();
      subscriptionsRepository.findOne
        .mockResolvedValueOnce(null) // handleWebhookEvent's own lookup sees no row yet
        .mockResolvedValueOnce({ id: 'winner-id', userId: INTERNAL_USER_ID }); // re-fetch after the race
      subscriptionsRepository.save.mockRejectedValue({ code: 'ER_DUP_ENTRY' });

      await service.handleWebhookEvent(buildEvent());

      expect(subscriptionsRepository.update).toHaveBeenCalledWith(
        { id: 'winner-id' },
        expect.objectContaining({ userId: INTERNAL_USER_ID }),
      );
    });
  });
});
