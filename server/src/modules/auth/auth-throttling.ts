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
/** The parts of an incoming request the throttlers read. */
interface ThrottledRequest {
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
  body?: unknown;
}

export function getClientIp(req: ThrottledRequest): string {
  const ip =
    process.env.RENDER === 'true'
      ? req.headers?.['cf-connecting-ip']
      : undefined;
  return (typeof ip === 'string' && ip) || req.ip || 'unknown';
}

function getEmail(req: ThrottledRequest): string {
  const body = req.body as { email?: unknown } | undefined;
  const email = body?.email;
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/** For endpoints that send emails: whoever asks, the same inbox gets few. */
export const byEmail = (req: ThrottledRequest): string => getEmail(req);

/** For login: guessing one account's password, without letting a stranger lock its owner out. */
export const byEmailAndIp = (req: ThrottledRequest): string =>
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
      !getEmail(context.switchToHttp().getRequest<ThrottledRequest>()),
  },
];

@Injectable()
export class AuthThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: ThrottledRequest): Promise<string> {
    return Promise.resolve(getClientIp(req));
  }
}
