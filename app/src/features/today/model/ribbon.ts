// Лента дат над днём, как в v1: два дня до, сегодня, два после. Даты и день
// недели считает движок (FE-4), здесь только раскладка.
import { daysFrom, type Calendar, type CalendarDay } from "../../../core/calendar";
import type { LocalDate } from "../../../core/domain";

export type { Calendar } from "../../../core/calendar";

export interface RibbonDay extends CalendarDay {
  isToday: boolean;
}

export const RIBBON_BEFORE = 2;
export const RIBBON_AFTER = 2;

export function ribbonDays(today: LocalDate, calendar: Calendar): RibbonDay[] {
  const first = calendar.addDays(today, -RIBBON_BEFORE);
  return daysFrom(first, RIBBON_BEFORE + 1 + RIBBON_AFTER, calendar).map((d) => ({
    ...d,
    isToday: d.date === today,
  }));
}
