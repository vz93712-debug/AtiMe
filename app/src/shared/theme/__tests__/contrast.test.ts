// FE-7 и NFR-08: каждая пара токенов из CONTRAST_RULES держит порог WCAG AA
// в обеих темах. Новый токен без правила контраста не проходит ревью.
import {
  CONTRAST_RULES,
  contrastRatio,
  darkColors,
  isHexColor,
  lightColors,
  relativeLuminance,
} from "..";

describe("contrastRatio", () => {
  test("чёрный на белом — 21:1, цвет сам с собой — 1:1", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#6750A4", "#6750A4")).toBe(1);
  });

  test("порядок аргументов не важен", () => {
    expect(contrastRatio("#FFFFFF", "#767676")).toBe(contrastRatio("#767676", "#FFFFFF"));
  });

  test("известные значения WCAG: #767676 на белом проходит, #777777 — нет", () => {
    expect(contrastRatio("#767676", "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeLessThan(4.5);
  });

  test("приглушённый текст светлой темы v1 не прошёл бы проверку (ERR-27)", () => {
    expect(contrastRatio("#9CA3AF", "#FFFFFF")).toBeLessThan(3);
  });

  test("отвергает не #RRGGBB", () => {
    expect(() => relativeLuminance("#FFF")).toThrow();
    expect(() => relativeLuminance("rgba(0,0,0,0.5)")).toThrow();
    expect(isHexColor("#12ab9F")).toBe(true);
  });
});

describe.each([
  ["светлая", lightColors],
  ["тёмная", darkColors],
])("палитра: %s тема", (_name, colors) => {
  test("все токены — непрозрачные #RRGGBB", () => {
    for (const value of Object.values(colors)) {
      expect(isHexColor(value)).toBe(true);
    }
  });

  test.each(CONTRAST_RULES.map((r) => [r.fg, r.bg, r.min] as const))(
    "%s поверх %s не ниже %s:1",
    (fg, bg, min) => {
      expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(min);
    },
  );
});

test("в обеих темах один и тот же набор токенов", () => {
  expect(Object.keys(lightColors).sort()).toEqual(Object.keys(darkColors).sort());
});

test("правила контраста ссылаются только на существующие токены", () => {
  for (const { fg, bg } of CONTRAST_RULES) {
    expect(lightColors).toHaveProperty(fg);
    expect(lightColors).toHaveProperty(bg);
  }
});
