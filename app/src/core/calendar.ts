// Ряды дней для лент и выбора даты. Сами даты и день недели считает движок
// (FE-4): здесь только перебор через его addDays и weekStart.
import type { LocalDate } from "./domain";

export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Calendar {
  weekStart(date: LocalDate): LocalDate;
  addDays(date: LocalDate, days: number): LocalDate;
}

export interface CalendarDay {
  date: LocalDate;
  weekday: IsoWeekday;
  /** Число месяца без ведущего нуля */
  day: number;
}

/** День недели ISO (1 = понедельник) через понедельник недели. */
export function isoWeekday(date: LocalDate, calendar: Calendar): IsoWeekday {
  const monday = calendar.weekStart(date);
  for (let offset = 0; offset < 7; offset += 1) {
    if (calendar.addDays(monday, offset) === date) return (offset + 1) as IsoWeekday;
  }
  throw new Error(`weekStart(${date}) = ${monday} не в той же неделе`);
}

/** count дней подряд начиная с first. */
export function daysFrom(first: LocalDate, count: number, calendar: Calendar): CalendarDay[] {
  const firstWeekday = isoWeekday(first, calendar);
  return Array.from({ length: count }, (_, i) => {
    const date = calendar.addDays(first, i);
    return {
      date,
      weekday: (((firstWeekday - 1 + i) % 7) + 1) as IsoWeekday,
      day: Number(date.slice(8, 10)),
    };
  });
}
