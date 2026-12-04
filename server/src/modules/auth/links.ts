/** GitHub Pages site built from links/; LINKS_BASE_URL overrides it. */
const DEFAULT_LINKS_BASE_URL = 'https://galfiery.github.io/fleexo';

export function getResetPasswordLink(token: string): string {
  const base = process.env.LINKS_BASE_URL?.trim() || DEFAULT_LINKS_BASE_URL;

  return `${base.replace(/\/+$/, '')}/invite/reset-password?token=${encodeURIComponent(token)}`;
}
