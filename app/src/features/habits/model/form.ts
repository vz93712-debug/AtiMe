// Форма редактора привычки (FR-HAB-01…03). Здесь только заполненность
// полей; правила расписания проверяет движок при записи (FE-4).
import {
  DAY_PARTS,
  WEEKLY_COUNT_MAX,
  WEEKLY_COUNT_MIN,
  type DayPart,
  type Schedule,
} from "../../../core/domain";

export type ScheduleKind = Schedule["kind"];
export const SCHEDULE_KINDS: readonly ScheduleKind[] = ["daily", "weekdays", "weekly_count"];

export const DEFAULT_WEEKLY_COUNT = 3;

export type HabitForm = {
  action: string;
  miniAction: string;
  /** Пустая строка — якоря нет. */
  anchor: string;
  dayPart: DayPart | null;
  identityId: string | null;
  scheduleKind: ScheduleKind;
  /** ISO-дни для «по дням недели», по возрастанию. */
  days: number[];
  /** Для «N раз в неделю». */
  count: number;
};

export type HabitFormField = "action" | "miniAction" | "dayPart" | "identityId" | "days";

/** Сохранённая привычка в виде, который нужен форме. */
export type HabitSnapshot = {
  action: string;
  miniAction: string;
  anchor: string | null;
  dayPart: DayPart;
  identityId: string;
  schedule: Schedule;
};

export function parseDayPart(value: string | null | undefined): DayPart | null {
  return DAY_PARTS.find((p) => p === value) ?? null;
}

export function emptyForm(dayPart: DayPart | null, identityId: string | null): HabitForm {
  return {
    action: "",
    miniAction: "",
    anchor: "",
    dayPart,
    identityId,
    scheduleKind: "daily",
    days: [],
    count: DEFAULT_WEEKLY_COUNT,
  };
}

export function formFromHabit(habit: HabitSnapshot): HabitForm {
  const { schedule } = habit;
  return {
    action: habit.action,
    miniAction: habit.miniAction,
    anchor: habit.anchor ?? "",
    dayPart: habit.dayPart,
    identityId: habit.identityId,
    scheduleKind: schedule.kind,
    days: schedule.kind === "weekdays" ? [...schedule.days] : [],
    count: schedule.kind === "weekly_count" ? schedule.count : DEFAULT_WEEKLY_COUNT,
  };
}

export function toSchedule(form: HabitForm): Schedule {
  switch (form.scheduleKind) {
    case "daily":
      return { kind: "daily" };
    case "weekdays":
      return { kind: "weekdays", days: [...form.days] };
    case "weekly_count":
      return { kind: "weekly_count", count: form.count };
  }
}

/** Поля, которые нужно заполнить, в порядке формы. Пусто — можно сохранять. */
export function missingFields(form: HabitForm): HabitFormField[] {
  const missing: HabitFormField[] = [];
  if (form.action.trim() === "") missing.push("action");
  if (form.miniAction.trim() === "") missing.push("miniAction");
  if (form.dayPart === null) missing.push("dayPart");
  if (form.identityId === null) missing.push("identityId");
  if (form.scheduleKind === "weekdays" && form.days.length === 0) missing.push("days");
  return missing;
}

export function toggleDay(days: readonly number[], day: number): number[] {
  return days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b);
}

export function stepCount(count: number, delta: number): number {
  return Math.min(WEEKLY_COUNT_MAX, Math.max(WEEKLY_COUNT_MIN, count + delta));
}

/** Части фразы «После … я …» для живой формулы (FR-ONB-02); пустая часть — null. */
export function formulaParts(form: HabitForm): { anchor: string | null; action: string | null } {
  const anchor = form.anchor.trim();
  const action = form.action.trim();
  return { anchor: anchor === "" ? null : anchor, action: action === "" ? null : action };
}
