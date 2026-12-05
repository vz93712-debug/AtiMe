// Контраст по WCAG 2.x (FE-7, NFR-08). Только непрозрачные цвета #RRGGBB:
// у полупрозрачного цвета контраст зависит от фона под ним.

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function isHexColor(value: string): boolean {
  return HEX_RE.test(value);
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** Относительная яркость цвета #RRGGBB, от 0 (чёрный) до 1 (белый). */
export function relativeLuminance(hex: string): number {
  if (!isHexColor(hex)) {
    throw new Error(`Ожидается цвет #RRGGBB, получено «${hex}»`);
  }
  const n = parseInt(hex.slice(1), 16);
  const r = channel((n >> 16) & 0xff);
  const g = channel((n >> 8) & 0xff);
  const b = channel(n & 0xff);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Контраст двух цветов, от 1 до 21. Порядок аргументов не важен. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
