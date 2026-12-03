/**
 * Font-size scale derived from the app's own most common values (see the
 * styling architecture audit) — covers body/label/heading text. Rare
 * display sizes (24px+, used once or twice for hero numbers) intentionally
 * stay as one-off literals rather than being forced into this scale.
 */
export const fontSize = {
  xs: 11,
  sm: 12,
  base: 14,
  md: 15,
  lg: 16,
  xl: 18,
  xxl: 20,
} as const;

export type FontSizeToken = keyof typeof fontSize;
