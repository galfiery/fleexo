import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PremiumGuard } from '../guards/premium.guard';

/**
 * Marks a route as Premium-only. Combines JwtAuthGuard (so req.user is
 * populated) with PremiumGuard (which checks the user's current plan).
 * No route uses this yet — apply it once specific Premium features are
 * decided, e.g. `@RequirePremium() @Post('export/pdf') ...`.
 */
export function RequirePremium() {
    return applyDecorators(UseGuards(JwtAuthGuard, PremiumGuard));
}
