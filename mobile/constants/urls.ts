// Public pages (links/), published on GitHub Pages. No trailing slash.
export const LINKS_BASE_URL = "https://galfiery.github.io/fleexo";

export const WEBSITE_URL = `${LINKS_BASE_URL}/`;
export const PRIVACY_POLICY_URL = `${LINKS_BASE_URL}/en/privacy`;
export const TERMS_OF_USE_URL =
  "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/";

export const getGroupInviteUrl = (token: string) =>
  `${LINKS_BASE_URL}/invite/invite-to-group?token=${encodeURIComponent(token)}`;
