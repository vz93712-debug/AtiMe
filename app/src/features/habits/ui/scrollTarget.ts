// Куда прокрутить форму, чтобы показать секцию с первой ошибкой.

export const SCROLL_MARGIN = 16;
/** Секция в этой доле экрана сверху считается видимой: прокрутка не нужна. */
const VISIBLE_SHARE = 2 / 3;

export interface ScrollMetrics {
  /** y секции с ошибкой в содержимом формы. */
  top: number;
  /** Текущая прокрутка. */
  offset: number;
  /** Высота видимой области; 0 — ещё не измерена. */
  viewport: number;
  /** Высота содержимого; 0 — ещё не измерена. */
  content: number;
  /** y всех секций формы: к их границам выравнивается прокрутка у нижнего края. */
  sectionTops: readonly number[];
}

/**
 * null — секция и так на экране. Иначе цель прокрутки: секция у верхнего края
 * с отступом. Если так прокрутить нельзя (ниже мало содержимого), форма встаёт
 * на ближайшую сверху границу секции, чтобы верхний заголовок не резался
 * посередине букв, при условии что секция с ошибкой остаётся в верхней половине.
 */
export function scrollTarget(m: ScrollMetrics, margin = SCROLL_MARGIN): number | null {
  const measured = m.viewport > 0 && m.content > 0;
  if (measured && m.top >= m.offset && m.top <= m.offset + m.viewport * VISIBLE_SHARE) return null;
  const want = Math.max(0, m.top - margin);
  if (!measured) return want;
  const max = Math.max(0, m.content - m.viewport);
  if (want <= max) return want;
  const snaps = m.sectionTops.map((y) => Math.max(0, y - margin)).filter((y) => y <= max);
  const snap = snaps.length > 0 ? Math.max(...snaps) : 0;
  return m.top - snap <= m.viewport / 2 ? snap : max;
}
