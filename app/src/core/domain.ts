// Словарь доменных значений DOC-04 §1–2. Имена совпадают с БД и API (ERR-14).

export const DAY_PARTS = [
  "morning",
  "afternoon",
  "evening",
  "anytime",
] as const;
export type DayPart = (typeof DAY_PARTS)[number];

export const CHECK_KINDS = ["full", "mini"] as const;
export type CheckKind = (typeof CHECK_KINDS)[number];

export const TASK_STATUSES = ["open", "done", "cancelled"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Состояние привычки (R-STR-3), вычисляет движок. */
export const HABIT_STATES = ["new", "active", "recovery", "broken", "paused"] as const;
export type HabitState = (typeof HABIT_STATES)[number];

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/**
 * Расписание привычки (DOC-04 §2). Форма проверяется типами, правила
 * (дни 1–7 без повторов, count 1–6) — HabitEngine.validateSchedule.
 */
export type Schedule =
  | { kind: "daily" }
  | { kind: "weekdays"; days: number[] }
  | { kind: "weekly_count"; count: number };

/** ISO-дни недели: 1 — понедельник, 7 — воскресенье. */
export const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

/**
 * Границы «N раз в неделю» для элементов ввода. Само правило проверяет
 * движок (validate_schedule в atime-core), здесь только пределы кнопок.
 */
export const WEEKLY_COUNT_MIN = 1;
export const WEEKLY_COUNT_MAX = 6;

/** Время начала частей дня, HH:MM. */
export type PartTimes = { morning: string; afternoon: string; evening: string };

/** Голоса за неделю: identity_id → число отметок (R-VOT-1, считает движок). */
export type Votes = Record<string, number>;

/** Календарная дата YYYY-MM-DD (R-TIME-1). */
export type LocalDate = string;

export const DEFAULT_DAY_START = "04:00";
export const DEFAULT_PART_TIMES: PartTimes = {
  morning: "08:00",
  afternoon: "13:00",
  evening: "20:00",
};
export const MAX_ACTIVE_IDENTITIES = 5;
