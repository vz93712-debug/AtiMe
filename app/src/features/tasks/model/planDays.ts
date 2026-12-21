// Варианты дня в листе задачи (FR-TSK-02): «Сегодня», «Завтра» и ряд
// ближайших дней. Любой день выбирается одним касанием, даты считает движок.
import { daysFrom, type Calendar, type CalendarDay } from "../../../core/calendar";
import type { LocalDate } from "../../../core/domain";

/** Сегодня, завтра и ещё две недели вперёд. */
export const PLAN_DAYS = 16;

export interface PlanDay extends CalendarDay {
  kind: "today" | "tomorrow" | "later";
}

export function planDays(today: LocalDate, calendar: Calendar): PlanDay[] {
  return daysFrom(today, PLAN_DAYS, calendar).map((d, i) => ({
    ...d,
    kind: i === 0 ? "today" : i === 1 ? "tomorrow" : "later",
  }));
}
