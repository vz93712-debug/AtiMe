// Подписи дат из строки YYYY-MM-DD: только подстановка из словаря, без
// вычислений с датой (их делает движок, FE-4).
import { format } from "./format";
import { ru } from "./ru";

type MonthKey = keyof typeof ru.months;

/** Месяц в родительном падеже: «декабря». */
export function monthName(isoDate: string): string {
  return ru.months[isoDate.slice(5, 7) as MonthKey] ?? "";
}

/** «5 декабря» */
export function dayMonth(isoDate: string): string {
  return format(ru.common.dayMonth, { day: Number(isoDate.slice(8, 10)), month: monthName(isoDate) });
}
