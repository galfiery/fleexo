/**
 * Spacing scale derived from the app's own most common padding/margin/gap
 * values (see the styling architecture audit) — not an invented scale, a
 * name for what was already the de facto standard across the codebase.
 * Values outside this scale are legitimate one-offs, not violations —
 * leave them as literals rather than rounding to the nearest token.
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export type SpacingToken = keyof typeof spacing;
