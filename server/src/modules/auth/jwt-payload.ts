/**
 * The claims of an access token: what AuthService signs and JwtStrategy
 * checks, so both sides read the same contract.
 */
export interface JwtPayload {
  sub: string;
  email: string;
  /**
   * The user's `token_version` when the token was issued. Missing from the
   * tokens issued before it existed: see tokenVersionOf.
   */
  tv?: number;
}

/** The claims of a token for this user, signed with its `token_version`. */
export function createJwtPayload(
  user: { id: string; email: string },
  tokenVersion: number,
): JwtPayload {
  return { sub: user.id, email: user.email, tv: tokenVersion };
}

/**
 * The `token_version` a token was signed with. A token without `tv`, issued
 * before the claim existed, counts as version 0: the column's starting value,
 * so it stays valid until the user's first password reset or change.
 */
export function tokenVersionOf(payload: JwtPayload): number {
  return payload.tv ?? 0;
}
