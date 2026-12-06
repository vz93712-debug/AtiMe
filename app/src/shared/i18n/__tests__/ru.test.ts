// NFR-12 и ERR-26: интерфейс только на русском, без «MORNING // 06:00».
import { format } from "../format";
import { ru } from "../ru";

/** Имена собственные, которые остаются латиницей. */
const ALLOWED_LATIN = ["Atime"];

function leaves(node: unknown, path: string[] = []): [string, string][] {
  if (typeof node === "string") return [[path.join("."), node]];
  if (node && typeof node === "object") {
    return Object.entries(node).flatMap(([key, value]) => leaves(value, [...path, key]));
  }
  throw new Error(`Неожиданное значение в словаре: ${path.join(".")}`);
}

const { dev, ...product } = ru;
const productStrings = leaves(product);

test("в словаре есть строки продукта", () => {
  expect(productStrings.length).toBeGreaterThan(0);
  expect(leaves(dev).length).toBeGreaterThan(0);
});

test.each(productStrings)("%s — по-русски", (_path, value) => {
  // {n}, {day} — места подстановки (format), пользователь их не видит
  const shown = value.replace(/\{\w+\}/g, "");
  const rest = ALLOWED_LATIN.reduce((text, word) => text.split(word).join(""), shown);
  expect(rest).not.toMatch(/[A-Za-z]/);
});

test.each(leaves(ru))("%s — не пустая строка без пробелов по краям", (_path, value) => {
  expect(value.trim()).toBe(value);
  expect(value.length).toBeGreaterThan(0);
});

test("format подставляет значения и оставляет незнакомые места как есть", () => {
  expect(format("Сделано {done} из {total}", { done: 2, total: 5 })).toBe("Сделано 2 из 5");
  expect(format("Серия: {n}", {})).toBe("Серия: {n}");
});
