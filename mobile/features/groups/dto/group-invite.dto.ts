export interface GroupInvite {
  /** Secret part of the invite link. Single-use. */
  token: string;
  expiresAt: string;
}
