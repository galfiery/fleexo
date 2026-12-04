/**
 * Body of POST /groups/invites/accept. The token travels in the body, not
 * the URL, so it doesn't end up in access or proxy logs.
 */
export interface AcceptGroupInviteRequestDto {
  token: string;
}
