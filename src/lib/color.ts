/** WCAG relative luminance of a #rgb or #rrggbb colour; null for anything else. */
export function luminance(color: string): number | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Of `dark` and `light`, the ink that stands out more on `bg`. Colours it can't read get `dark`. */
export function inkOn(bg: string, dark: string, light: string): string {
  const [l, d, w] = [luminance(bg), luminance(dark), luminance(light)];
  if (l === null || d === null || w === null) return dark;
  return contrast(l, w) > contrast(l, d) ? light : dark;
}
