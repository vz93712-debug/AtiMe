// Подписи дат из строки YYYY-MM-DD: только подстановка из словаря, без
// вычислений с датой (их делает движок, FE-4).
import type { LocalDate } from "../../../core/domain";
import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";

type MonthKey = keyof typeof ru.months;

export function monthName(date: LocalDate): string {
  return ru.months[date.slice(5, 7) as MonthKey] ?? "";
}

/** «5 декабря» */
export function dateTitle(date: LocalDate): string {
  return format(ru.today.date, { day: Number(date.slice(8, 10)), month: monthName(date) });
}
