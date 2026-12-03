/** Extracts [r, g, b] from a hex ("#fff"/"#ffffff") or rgb(a)(...) color string. */
export function extractRGB(color: string): [number, number, number] {
  if (color.startsWith("rgba") || color.startsWith("rgb")) {
    const parts = color.match(/[\d.]+/g);
    if (parts && parts.length >= 3)
      return [parseInt(parts[0]), parseInt(parts[1]), parseInt(parts[2])];
  }
  if (color.startsWith("#")) {
    const clean = color.replace("#", "");
    const full =
      clean.length === 3
        ? clean
            .split("")
            .map((ch) => ch + ch)
            .join("")
        : clean;
    return [
      parseInt(full.substring(0, 2), 16),
      parseInt(full.substring(2, 4), 16),
      parseInt(full.substring(4, 6), 16),
    ];
  }
  return [139, 92, 246]; // fallback viola
}

/** Returns the given hex or rgb(a) color as an rgba(...) string at the given alpha. */
export function withAlpha(color: string, alpha: number): string {
  const [r, g, b] = extractRGB(color);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
