/** Until LINKS_BASE_URL is set to the GitHub Pages address of links/ (same paths). */
const DEFAULT_LINKS_BASE_URL = 'https://fleexo-app.vercel.app';

export function getResetPasswordLink(token: string): string {
  const base = process.env.LINKS_BASE_URL?.trim() || DEFAULT_LINKS_BASE_URL;

  return `${base.replace(/\/+$/, '')}/invite/reset-password?token=${encodeURIComponent(token)}`;
}
