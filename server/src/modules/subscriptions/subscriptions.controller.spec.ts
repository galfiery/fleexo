import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { WebhookAuthGuard } from '../auth/guards/webhook-auth.guard';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

describe('SubscriptionsController RevenueCat webhook body', () => {
  let app: INestApplication;
  const service = {
    handleWebhookEvent: jest.fn(),
    recordInvalidWebhook: jest.fn(),
  };

  beforeAll(async () => {
    app = await createControllerApp(SubscriptionsController, {
      service: { provide: SubscriptionsService, mock: service },
      openGuards: [WebhookAuthGuard],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    for (const method of Object.values(service))
      method.mockReset().mockResolvedValue(undefined);
  });

  const webhook = (body: object) =>
    request(app.getHttpServer())
      .post('/subscriptions/webhook/revenuecat')
      .send(body);

  /** Trimmed from a real RevenueCat RENEWAL delivery. */
  const event = {
    id: 'evt-1',
    type: 'RENEWAL',
    app_user_id: 'user-1',
    original_app_user_id: '$RCAnonymousID:abc',
    product_id: 'com.fleexoapp.subscription.premium.monthly',
    entitlement_ids: ['premium'],
    period_type: 'NORMAL',
    store: 'APP_STORE',
    environment: 'PRODUCTION',
    event_timestamp_ms: 1765000000000,
    purchased_at_ms: 1765000000000,
    expiration_at_ms: 1767600000000,
    transferred_to: null,
    price: 2.99,
    currency: 'EUR',
    subscriber_attributes: { $email: { value: 'x@y.it' } },
  };

  it('passes the event with the fields the backend does not declare', async () => {
    await webhook({ api_version: '1.0', event }).expect(200);
    expect(service.handleWebhookEvent).toHaveBeenCalledWith(event);
  });

  it('accepts an event type the backend does not act on', async () => {
    const test = { id: 'evt-2', type: 'TEST', app_user_id: 'x' };
    await webhook({ event: test }).expect(200);
    expect(service.handleWebhookEvent).toHaveBeenCalledWith(test);
  });

  it('answers 200 without processing a body with no event', async () => {
    await webhook({ api_version: '1.0' }).expect(200);
    expect(service.handleWebhookEvent).not.toHaveBeenCalled();
  });

  it.each([
    ['an event without type', { event: { id: 'evt-3' } }],
    ['a price as text', { event: { ...event, price: '2.99' } }],
    ['an event that is not an object', { event: 'RENEWAL' }],
  ])(
    'answers 200 and records %s without processing it',
    async (_case, body) => {
      // A 400 would only make RevenueCat resend the same body.
      await webhook(body).expect(200, { received: true });
      expect(service.handleWebhookEvent).not.toHaveBeenCalled();
      expect(service.recordInvalidWebhook).toHaveBeenCalledWith(
        body,
        expect.arrayContaining([
          expect.objectContaining({ path: expect.stringMatching(/^event/) }),
        ]),
      );
    },
  );

  it('does not record a valid delivery as invalid', async () => {
    await webhook({ event }).expect(200);
    expect(service.recordInvalidWebhook).not.toHaveBeenCalled();
  });
});
