// Фасад HabitEngine (DOC-07 §2, FE-4): единственная точка, через которую
// приложение получает даты и правила. Внутри — Rust-движок atime-core
// через Turbo Module atime-core-native (ADR-004). Своей логики здесь нет:
// фасад переводит типы (engine-convert.ts) и ошибки.
import {
  EngineFfiError,
  addDays,
  canCheck,
  engineApiVersion,
  habitStatus,
  inbox,
  localDate,
  resolveChecks,
  reviewWeek,
  todayPlan,
  validateSchedule,
  weekStart,
  weekVotes,
} from "atime-core-native";

import type { LocalDate, Schedule, Votes } from "./domain";
import {
  fromFfi,
  toFfi,
  type CheckRecord,
  type HabitHistory,
  type HabitStatus,
  type PlanHabit,
  type PlanTask,
  type TodayPlan,
  type VoteHabit,
} from "./engine-convert";

export type {
  CheckRecord,
  HabitHistory,
  HabitStatus,
  PlanHabit,
  PlanTask,
  TodayPlan,
  VoteHabit,
} from "./engine-convert";

/** Версия контракта движка, под которую написан этот фасад. */
export const EXPECTED_ENGINE_API_VERSION = 2;

export type EngineErrorCode =
  | "invalid_timezone"
  | "invalid_day_start"
  | "moment_out_of_range"
  | "invalid_date"
  | "invalid_schedule"
  | "invalid_habit"
  | "engine_version_mismatch";

export class EngineError extends Error {
  readonly code: EngineErrorCode;

  constructor(code: EngineErrorCode, message: string) {
    super(message);
    this.name = "EngineError";
    this.code = code;
  }
}

export interface DaySettings {
  /** IANA, например Europe/Moscow */
  timezone: string;
  /** HH:MM, по умолчанию 04:00 */
  dayStart: string;
}

function callEngine<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err: unknown) {
    if (EngineFfiError.instanceOf(err)) {
      const { code, message } = EngineFfiError.Engine.getInner(err);
      throw new EngineError(code as EngineErrorCode, message);
    }
    throw err;
  }
}

/** Пояс устройства по данным Intl; настройки пользователя важнее. */
function deviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export const HabitEngine = {
  apiVersion(): number {
    return engineApiVersion();
  },

  /** Бросает EngineError, если нативный движок другой версии. */
  assertCompatible(): void {
    const actual = engineApiVersion();
    if (actual !== EXPECTED_ENGINE_API_VERSION) {
      throw new EngineError(
        "engine_version_mismatch",
        `atime-core API ${actual}, expected ${EXPECTED_ENGINE_API_VERSION}`,
      );
    }
  },

  // --- Время (R-TIME) ---

  /** Локальный день момента (R-TIME-2). */
  localDate(momentMs: number, settings: DaySettings): LocalDate {
    return callEngine(() => localDate(BigInt(momentMs), settings.timezone, settings.dayStart));
  },

  /** Сегодняшний локальный день. Единственное место, где читаются часы. */
  today(settings: DaySettings): LocalDate {
    return HabitEngine.localDate(Date.now(), settings);
  },

  deviceTimezone,

  /** Понедельник недели, в которую входит дата (ISO 8601). */
  weekStart(date: LocalDate): LocalDate {
    return callEngine(() => weekStart(date));
  },

  /** Дата со сдвигом на days дней (может быть отрицательным). */
  addDays(date: LocalDate, days: number): LocalDate {
    return callEngine(() => addDays(date, days));
  },

  // --- Привычки (R-SCH, R-STR, R-CHK) ---

  /**
   * Проверяет расписание (DOC-04 §2) и возвращает его каноничную форму для
   * сохранения. Невалидное — EngineError invalid_schedule.
   */
  validateSchedule(schedule: Schedule): Schedule {
    const canonical = callEngine(() => validateSchedule(JSON.stringify(schedule)));
    return JSON.parse(canonical) as Schedule;
  },

  /** Состояние, стрик, лучший стрик и назначенность на сегодня. */
  habitStatus(history: HabitHistory, today: LocalDate): HabitStatus {
    return callEngine(() => fromFfi.habitStatus(habitStatus(toFfi.habit(history), today)));
  },

  /** Можно ли поставить или снять отметку за дату (сегодня или вчера). */
  canCheck(date: LocalDate, today: LocalDate): boolean {
    return callEngine(() => canCheck(date, today));
  },

  /**
   * Разбор дублей отметок после синхронизации (R-CHK-1): id отметок,
   * которые нужно удалить. Остаётся full, при равенстве — более ранняя.
   */
  resolveChecks(checks: readonly CheckRecord[]): string[] {
    return callEngine(() => resolveChecks(checks.map(toFfi.checkRecord)));
  },

  // --- Экраны «Сегодня» и «Инбокс» ---

  /** Привычки и задачи на сегодня, уже в порядке показа по частям дня. */
  todayPlan(
    habits: readonly PlanHabit[],
    tasks: readonly PlanTask[],
    today: LocalDate,
  ): TodayPlan {
    return callEngine(() =>
      fromFfi.todayPlan(
        todayPlan(habits.map(toFfi.planHabit), tasks.map(toFfi.planTask), today),
      ),
    );
  },

  /** id задач инбокса (R-INB-1): сначала просроченные, затем без даты. */
  inbox(tasks: readonly PlanTask[], today: LocalDate): string[] {
    return callEngine(() => inbox(tasks.map(toFfi.planTask), today));
  },

  // --- Идентичности и недельный обзор (R-VOT, FR-REV) ---

  /** Голоса идентичностей за неделю с weekStart (R-VOT-1), включая нули. */
  weekVotes(habits: readonly VoteHabit[], weekStart: LocalDate): Votes {
    const rows = callEngine(() =>
      weekVotes(
        habits.map((habit) => ({ identityId: habit.identityId, checkDates: [...habit.checkDates] })),
        weekStart,
      ),
    );
    return Object.fromEntries(rows.map((row) => [row.identityId, row.votes]));
  },

  /**
   * Неделя, обзор которой предлагается сегодня, или null. С воскресенья —
   * текущая, в понедельник и вторник — прошлая (FR-REV-01).
   */
  reviewWeek(today: LocalDate): LocalDate | null {
    return callEngine(() => reviewWeek(today)) ?? null;
  },
};
