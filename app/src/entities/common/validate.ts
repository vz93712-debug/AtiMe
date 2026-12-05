// Проверки полей из DOC-04 §2. Правила расписаний, стриков и дат считает
// движок (FE-4); здесь только формат и длина.
import type { LocalDate } from "../../core/domain";

import { RepoError } from "./errors";

const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Длина в символах Unicode, а не в UTF-16. */
export function textLength(value: string): number {
  return Array.from(value).length;
}

/** Обрезает пробелы и проверяет длину min…max. */
export function requireText(
  field: string,
  value: string,
  min: number,
  max: number,
): string {
  const trimmed = value.trim();
  const len = textLength(trimmed);
  if (len < min || len > max) {
    throw new RepoError(
      "text_length",
      `${field}: длина ${len}, нужно ${min}–${max}`,
    );
  }
  return trimmed;
}

/** Пустая строка и null дают null, иначе проверяет длину ≤ max. */
export function optionalText(
  field: string,
  value: string | null | undefined,
  max: number,
): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return requireText(field, trimmed, 1, max);
}

export function requireDate(field: string, value: LocalDate): LocalDate {
  if (!DATE_RE.test(value)) {
    throw new RepoError(
      "invalid_date",
      `${field}: ожидается YYYY-MM-DD, получено ${value}`,
    );
  }
  return value;
}

export function requireHhMm(field: string, value: string): string {
  if (!HHMM_RE.test(value)) {
    throw new RepoError(
      "invalid_value",
      `${field}: ожидается HH:MM, получено ${value}`,
    );
  }
  return value;
}

export function requireOneOf<T extends string>(
  field: string,
  value: string,
  allowed: readonly T[],
): T {
  const found = allowed.find((a) => a === value);
  if (found === undefined) {
    throw new RepoError(
      "invalid_value",
      `${field}: ${value} не из ${allowed.join(", ")}`,
    );
  }
  return found;
}

/**
 * Даты YYYY-MM-DD сравниваются как строки: лексикографический порядок
 * совпадает с календарным. Ничего не вычисляет, только сравнивает.
 */
export function isBefore(a: LocalDate, b: LocalDate): boolean {
  return a < b;
}
