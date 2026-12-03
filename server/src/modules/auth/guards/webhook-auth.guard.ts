import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'crypto';

/**
 * Guards inbound webhooks (e.g. RevenueCat) with a shared-secret bearer
 * token configured on both sides — RevenueCat lets you set a custom
 * Authorization header value per webhook in its dashboard. Unlike the rest
 * of the app's "empty env var = feature stays inert" convention, an unset
 * secret here fails closed: a webhook endpoint with no configured secret
 * would otherwise accept requests from anyone.
 */
@Injectable()
export class WebhookAuthGuard implements CanActivate {
    constructor(private readonly configService: ConfigService) {}

    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest();
        const authHeader: string | undefined = request.headers['authorization'];
        const secret = this.configService.get<string>('REVENUECAT_WEBHOOK_TOKEN');

        if (!secret) {
            throw new UnauthorizedException('Webhook secret is not configured.');
        }

        const expected = `Bearer ${secret}`;
        if (!authHeader || !this.safeCompare(authHeader, expected)) {
            throw new UnauthorizedException('Invalid webhook token');
        }

        return true;
    }

    private safeCompare(a: string, b: string): boolean {
        const bufA = Buffer.from(a);
        const bufB = Buffer.from(b);
        if (bufA.length !== bufB.length) return false;

        return timingSafeEqual(bufA, bufB);
    }
}
