// Лента дат над днём, как в v1: два дня до, сегодня, два после. Даты и день
// недели считает движок (FE-4), здесь только раскладка.
import type { LocalDate } from "../../../core/domain";

export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface RibbonDay {
  date: LocalDate;
  weekday: IsoWeekday;
  /** Число месяца без ведущего нуля */
  day: number;
  isToday: boolean;
}

export interface Calendar {
  weekStart(date: LocalDate): LocalDate;
  addDays(date: LocalDate, days: number): LocalDate;
}

export const RIBBON_BEFORE = 2;
export const RIBBON_AFTER = 2;

/** День недели ISO (1 = понедельник) через понедельник недели. */
function isoWeekday(date: LocalDate, calendar: Calendar): IsoWeekday {
  const monday = calendar.weekStart(date);
  for (let offset = 0; offset < 7; offset += 1) {
    if (calendar.addDays(monday, offset) === date) return (offset + 1) as IsoWeekday;
  }
  throw new Error(`weekStart(${date}) = ${monday} не в той же неделе`);
}

export function ribbonDays(today: LocalDate, calendar: Calendar): RibbonDay[] {
  const first = calendar.addDays(today, -RIBBON_BEFORE);
  const firstWeekday = isoWeekday(first, calendar);
  return Array.from({ length: RIBBON_BEFORE + 1 + RIBBON_AFTER }, (_, i) => {
    const date = calendar.addDays(first, i);
    return {
      date,
      weekday: (((firstWeekday - 1 + i) % 7) + 1) as IsoWeekday,
      day: Number(date.slice(8, 10)),
      isToday: date === today,
    };
  });
}
