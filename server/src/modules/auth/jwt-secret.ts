import { ConfigService } from '@nestjs/config';

const MIN_LENGTH = 32;

/**
 * The only place JWT_SECRET is read, so signing (AuthModule) and verification
 * (JwtStrategy) can't diverge. Throws, stopping startup, on a missing or short
 * secret: whoever guesses it can sign in as any user.
 */
export function getJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET')?.trim();

  if (!secret || secret.length < MIN_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set and at least ${MIN_LENGTH} characters long`,
    );
  }

  return secret;
}
