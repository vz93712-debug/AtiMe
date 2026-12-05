// Перевод между доменными типами приложения (строки DOC-04, null) и
// типами привязок UniFFI (числовые enum, необязательные поля, bigint).
// Только перекладка полей: правил здесь нет (FE-4, ADR-004).
import {
  CheckKind as FfiCheckKind,
  DayPart as FfiDayPart,
  HabitState as FfiHabitState,
  TaskStatus as FfiTaskStatus,
  type CheckRecord as FfiCheckRecord,
  type HabitInput as FfiHabitInput,
  type HabitStatus as FfiHabitStatus,
  type PlanHabit as FfiPlanHabit,
  type PlanTask as FfiPlanTask,
  type TodayPlan as FfiTodayPlan,
} from "atime-core-native";

import type {
  CheckKind,
  DayPart,
  HabitState,
  LocalDate,
  Schedule,
  TaskStatus,
} from "./domain";

/** История привычки, по которой движок считает статус (R-SCH, R-STR). */
export interface HabitHistory {
  startDate: LocalDate;
  archived: boolean;
  /** Записи habit_schedules; порядок не важен. */
  schedules: readonly { fromDate: LocalDate; schedule: Schedule }[];
  /** toDate — последний день паузы включительно, null — пауза идёт. */
  pauses: readonly { fromDate: LocalDate; toDate: LocalDate | null }[];
  checks: readonly { date: LocalDate; kind: CheckKind }[];
}

export interface HabitStatus {
  state: HabitState;
  streak: number;
  bestStreak: number;
  /** Показывать ли привычку в «Сегодня» (R-SCH-1, R-SCH-2). */
  dueToday: boolean;
  todayCheck: CheckKind | null;
  /** Только для weekly_count: отметок за неделю из count. */
  weekProgress: { done: number; target: number } | null;
}

export interface PlanHabit {
  id: string;
  dayPart: DayPart;
  position: number;
  history: HabitHistory;
}

export interface PlanTask {
  id: string;
  status: TaskStatus;
  plannedDate: LocalDate | null;
  dayPart: DayPart | null;
  position: number;
}

export interface TodayPlan {
  habits: { id: string; dayPart: DayPart; status: HabitStatus }[];
  tasks: { id: string; dayPart: DayPart; done: boolean }[];
}

export interface VoteHabit {
  identityId: string;
  checkDates: readonly LocalDate[];
}

/** Отметка с полями, нужными для разбора конфликта (R-CHK-1). */
export interface CheckRecord {
  id: string;
  habitId: string;
  date: LocalDate;
  kind: CheckKind;
  /** Миллисекунды UTC */
  createdAt: number;
}

const CHECK_KINDS: Record<CheckKind, FfiCheckKind> = {
  full: FfiCheckKind.Full,
  mini: FfiCheckKind.Mini,
};
const DAY_PARTS: Record<DayPart, FfiDayPart> = {
  morning: FfiDayPart.Morning,
  afternoon: FfiDayPart.Afternoon,
  evening: FfiDayPart.Evening,
  anytime: FfiDayPart.Anytime,
};
const TASK_STATUSES: Record<TaskStatus, FfiTaskStatus> = {
  open: FfiTaskStatus.Open,
  done: FfiTaskStatus.Done,
  cancelled: FfiTaskStatus.Cancelled,
};
const HABIT_STATES: Record<HabitState, FfiHabitState> = {
  new: FfiHabitState.New,
  active: FfiHabitState.Active,
  recovery: FfiHabitState.Recovery,
  broken: FfiHabitState.Broken,
  paused: FfiHabitState.Paused,
};

function invert<K extends string, V extends number>(table: Record<K, V>): Map<V, K> {
  return new Map(Object.entries(table).map(([key, value]) => [value as V, key as K]));
}

function lookup<V, K>(table: Map<V, K>, value: V): K {
  const key = table.get(value);
  if (key === undefined) {
    throw new Error(`atime-core returned unknown enum value ${String(value)}`);
  }
  return key;
}

const CHECK_KIND_OF = invert(CHECK_KINDS);
const DAY_PART_OF = invert(DAY_PARTS);
const HABIT_STATE_OF = invert(HABIT_STATES);

export const toFfi = {
  habit(history: HabitHistory): FfiHabitInput {
    return {
      startDate: history.startDate,
      archived: history.archived,
      schedules: history.schedules.map((entry) => ({
        fromDate: entry.fromDate,
        schedule: JSON.stringify(entry.schedule),
      })),
      pauses: history.pauses.map((pause) => ({
        fromDate: pause.fromDate,
        toDate: pause.toDate ?? undefined,
      })),
      checks: history.checks.map((check) => ({
        date: check.date,
        kind: CHECK_KINDS[check.kind],
      })),
    };
  },

  planHabit(habit: PlanHabit): FfiPlanHabit {
    return {
      id: habit.id,
      dayPart: DAY_PARTS[habit.dayPart],
      position: habit.position,
      habit: toFfi.habit(habit.history),
    };
  },

  planTask(task: PlanTask): FfiPlanTask {
    return {
      id: task.id,
      status: TASK_STATUSES[task.status],
      plannedDate: task.plannedDate ?? undefined,
      dayPart: task.dayPart === null ? undefined : DAY_PARTS[task.dayPart],
      position: task.position,
    };
  },

  checkRecord(check: CheckRecord): FfiCheckRecord {
    return {
      id: check.id,
      habitId: check.habitId,
      date: check.date,
      kind: CHECK_KINDS[check.kind],
      createdAt: BigInt(check.createdAt),
    };
  },
};

export const fromFfi = {
  habitStatus(status: FfiHabitStatus): HabitStatus {
    return {
      state: lookup(HABIT_STATE_OF, status.state),
      streak: status.streak,
      bestStreak: status.bestStreak,
      dueToday: status.dueToday,
      todayCheck:
        status.todayCheck === undefined ? null : lookup(CHECK_KIND_OF, status.todayCheck),
      weekProgress: status.weekProgress
        ? { done: status.weekProgress.done, target: status.weekProgress.target }
        : null,
    };
  },

  todayPlan(plan: FfiTodayPlan): TodayPlan {
    return {
      habits: plan.habits.map((habit) => ({
        id: habit.id,
        dayPart: lookup(DAY_PART_OF, habit.dayPart),
        status: fromFfi.habitStatus(habit.status),
      })),
      tasks: plan.tasks.map((task) => ({
        id: task.id,
        dayPart: lookup(DAY_PART_OF, task.dayPart),
        done: task.done,
      })),
    };
  },
};
