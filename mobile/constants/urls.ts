// Public pages (links/). Set it to the GitHub Pages address, without a
// trailing slash, once they are published there: the paths are the same.
export const LINKS_BASE_URL = "https://fleexo-app.vercel.app";

export const WEBSITE_URL = `${LINKS_BASE_URL}/`;
export const PRIVACY_POLICY_URL = `${LINKS_BASE_URL}/en/privacy`;
export const TERMS_OF_USE_URL =
  "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/";

export const getGroupInviteUrl = (groupId: string) =>
  `${LINKS_BASE_URL}/invite/invite-to-group?groupId=${groupId}`;
