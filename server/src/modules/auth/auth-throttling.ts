import { ExecutionContext, Injectable } from '@nestjs/common';
import {
  ThrottlerGuard,
  ThrottlerModuleOptions,
  minutes,
} from '@nestjs/throttler';

/**
 * On Render every request comes through Cloudflare, which always overwrites
 * this header. Anywhere else the client could forge it. Never use
 * X-Forwarded-For: its first entry is whatever the client sent.
 */
export function getClientIp(req: any): string {
  const ip =
    process.env.RENDER === 'true'
      ? req.headers?.['cf-connecting-ip']
      : undefined;
  return (typeof ip === 'string' && ip) || req.ip || 'unknown';
}

function getEmail(req: any): string {
  const email = req.body?.email;
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/** For endpoints that send emails: whoever asks, the same inbox gets few. */
export const byEmail = (req: any): string => getEmail(req);

/** For login: guessing one account's password, without letting a stranger lock its owner out. */
export const byEmailAndIp = (req: any): string =>
  `${getEmail(req)}|${getClientIp(req)}`;

/** Counters are per endpoint, in memory: they assume a single server instance. */
export const AUTH_THROTTLERS: ThrottlerModuleOptions = [
  // Generous: mobile carriers put many users behind one address.
  { name: 'ip', limit: 100, ttl: minutes(15) },
  {
    name: 'account',
    limit: 10,
    ttl: minutes(15),
    getTracker: byEmailAndIp,
    skipIf: (context: ExecutionContext) =>
      !getEmail(context.switchToHttp().getRequest()),
  },
];

@Injectable()
export class AuthThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: any): Promise<string> {
    return getClientIp(req);
  }
}
