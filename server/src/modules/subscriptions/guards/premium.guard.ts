import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { SubscriptionsService } from '../subscriptions.service';
import { SubscriptionPlan } from '../dto/subscription.dto';

/**
 * Blocks a route unless the authenticated user (req.user, populated by
 * JwtAuthGuard) currently has the Premium plan. Use via the @RequirePremium()
 * decorator rather than directly.
 */
@Injectable()
export class PremiumGuard implements CanActivate {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<{ user: { id: string } }>();
    const userId = request.user?.id;

    const plan = await this.subscriptionsService.getCurrentPlan(userId);
    if (plan !== SubscriptionPlan.PREMIUM) {
      throw new ForbiddenException('This feature requires Fleexo Premium.');
    }

    return true;
  }
}
