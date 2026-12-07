import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WebhookAuthGuard } from '../auth/guards/webhook-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/users.entity';
import { SubscriptionsService } from './subscriptions.service';
import type { SubscriptionDetail } from './dto/subscription.dto';
import { revenueCatWebhookSchema } from './dto/revenuecat-webhook.schema';
import { toValidationErrors } from '../../common/zod-validation.pipe';
import { SubscriptionPlan } from './dto/subscription.dto';

@Controller('subscriptions')
export class SubscriptionsController {
  private readonly logger = new Logger(SubscriptionsController.name);

  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMine(@CurrentUser() user: User): Promise<{
    plan: SubscriptionPlan;
    subscription: SubscriptionDetail | null;
  }> {
    const [plan, subscription] = await Promise.all([
      this.subscriptionsService.getCurrentPlan(user.id),
      this.subscriptionsService.getSubscriptionDetail(user.id),
    ]);

    return { plan, subscription };
  }

  /**
   * Called by the client when its on-device RevenueCat SDK reports the
   * Premium entitlement is active but our own mirror still says Standard
   * (e.g. a missed webhook). Verifies directly against RevenueCat's API
   * rather than trusting the client, and self-heals the local row when
   * genuinely active — see SubscriptionsService.reconcileWithRevenueCat.
   */
  @Post('reconcile')
  @UseGuards(JwtAuthGuard)
  async reconcile(@CurrentUser() user: User): Promise<{
    plan: SubscriptionPlan;
    subscription: SubscriptionDetail | null;
  }> {
    const plan = await this.subscriptionsService.reconcileWithRevenueCat(
      user.id,
    );
    const subscription = await this.subscriptionsService.getSubscriptionDetail(
      user.id,
    );

    return { plan, subscription };
  }

  /**
   * RevenueCat webhook. Configure this URL in the RevenueCat dashboard
   * (Project settings -> Integrations -> Webhooks) with the same
   * Authorization header value as REVENUECAT_WEBHOOK_TOKEN.
   *
   * Always answers 200 to an authenticated delivery, even one that doesn't
   * match revenueCatWebhookSchema: a 400 would only make RevenueCat resend
   * the same body until it gives up, and the event would be lost. Such a
   * delivery is recorded in the ledger instead (see recordInvalidWebhook).
   */
  @Post('webhook/revenuecat')
  @UseGuards(WebhookAuthGuard)
  @HttpCode(HttpStatus.OK)
  async handleRevenueCatWebhook(
    @Body() body: unknown,
  ): Promise<{ received: true }> {
    const parsed = revenueCatWebhookSchema.safeParse(body);
    if (!parsed.success) {
      await this.subscriptionsService.recordInvalidWebhook(
        body,
        toValidationErrors(parsed.error, body),
      );
    } else if (parsed.data.event) {
      await this.subscriptionsService.handleWebhookEvent(parsed.data.event);
    } else {
      // Not persisted to the webhook_events ledger — there's no event
      // id (or anything else) to key a row on — but still worth a
      // trace that *something* hit this endpoint with an unexpected
      // shape, e.g. a misconfigured webhook URL or a RevenueCat
      // payload format change.
      this.logger.warn(
        'Received RevenueCat webhook payload with no `event` field — ignoring',
      );
    }

    return { received: true };
  }
}
