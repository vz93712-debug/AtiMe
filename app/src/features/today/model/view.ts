// Модель экрана «Сегодня» (FR-TOD-01, FR-TOD-02): снимки строк БД → вход
// движка → секции по частям дня. Что показывать и в каком порядке, решает
// движок (todayPlan); здесь только склейка с текстами привычек и задач.
import type { PlanHabit, PlanTask, TodayPlan } from "../../../core/engine";
import {
  DAY_PARTS,
  type CheckKind,
  type DayPart,
  type HabitState,
  type LocalDate,
  type Schedule,
  type TaskStatus,
} from "../../../core/domain";

/** Снимки строк БД: только поля, которые нужны экрану и движку. */
export interface HabitRow {
  id: string;
  action: string;
  miniAction: string;
  anchor: string | null;
  dayPart: DayPart;
  position: number;
  startDate: LocalDate;
  archived: boolean;
}
export interface ScheduleRow {
  habitId: string;
  fromDate: LocalDate;
  schedule: Schedule;
}
export interface PauseRow {
  habitId: string;
  fromDate: LocalDate;
  toDate: LocalDate | null;
}
export interface CheckRow {
  habitId: string;
  date: LocalDate;
  kind: CheckKind;
}
export interface TaskRow {
  id: string;
  title: string;
  status: TaskStatus;
  plannedDate: LocalDate | null;
  dayPart: DayPart | null;
  position: number;
}

export interface TodaySource {
  habits: readonly HabitRow[];
  schedules: readonly ScheduleRow[];
  pauses: readonly PauseRow[];
  checks: readonly CheckRow[];
  tasks: readonly TaskRow[];
}

export interface TodayHabitItem {
  kind: "habit";
  id: string;
  action: string;
  miniAction: string;
  anchor: string | null;
  state: HabitState;
  streak: number;
  check: CheckKind | null;
  weekProgress: { done: number; target: number } | null;
  /** FR-TOD-02: подсказка двухминутной версии только в восстановлении. */
  recoveryHint: boolean;
}

export interface TodayTaskItem {
  kind: "task";
  id: string;
  title: string;
  done: boolean;
}

export type TodayItem = TodayHabitItem | TodayTaskItem;

export interface TodaySection {
  dayPart: DayPart;
  items: TodayItem[];
}

export interface TodayView {
  sections: TodaySection[];
  total: number;
  done: number;
}

export type PlanFn = (
  habits: readonly PlanHabit[],
  tasks: readonly PlanTask[],
  today: LocalDate,
) => TodayPlan;

function groupBy<T>(rows: readonly T[], key: (row: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const row of rows) {
    const list = out.get(key(row));
    if (list) list.push(row);
    else out.set(key(row), [row]);
  }
  return out;
}

/**
 * Входы движка. Привычка без расписания пропускается: так бывает на миг,
 * когда запрос привычек уже прислал новую строку, а запрос расписаний ещё нет.
 */
export function planInputs(source: TodaySource): { habits: PlanHabit[]; tasks: PlanTask[] } {
  const schedules = groupBy(source.schedules, (s) => s.habitId);
  const pauses = groupBy(source.pauses, (p) => p.habitId);
  const checks = groupBy(source.checks, (c) => c.habitId);
  const habits = source.habits.flatMap((habit): PlanHabit[] => {
    const own = schedules.get(habit.id);
    if (!own) return [];
    return [
      {
        id: habit.id,
        dayPart: habit.dayPart,
        position: habit.position,
        history: {
          startDate: habit.startDate,
          archived: habit.archived,
          schedules: own.map((s) => ({ fromDate: s.fromDate, schedule: s.schedule })),
          pauses: (pauses.get(habit.id) ?? []).map((p) => ({ fromDate: p.fromDate, toDate: p.toDate })),
          checks: (checks.get(habit.id) ?? []).map((c) => ({ date: c.date, kind: c.kind })),
        },
      },
    ];
  });
  const tasks = source.tasks.map((task) => ({
    id: task.id,
    status: task.status,
    plannedDate: task.plannedDate,
    dayPart: task.dayPart,
    position: task.position,
  }));
  return { habits, tasks };
}

export function buildTodayView(source: TodaySource, today: LocalDate, plan: PlanFn): TodayView {
  const inputs = planInputs(source);
  const result = plan(inputs.habits, inputs.tasks, today);
  const habitsById = new Map(source.habits.map((h) => [h.id, h]));
  const tasksById = new Map(source.tasks.map((t) => [t.id, t]));
  const byPart = new Map<DayPart, TodayItem[]>();
  const push = (part: DayPart, item: TodayItem) => {
    const list = byPart.get(part);
    if (list) list.push(item);
    else byPart.set(part, [item]);
  };

  for (const planned of result.habits) {
    const habit = habitsById.get(planned.id);
    if (!habit) continue;
    const { status } = planned;
    push(planned.dayPart, {
      kind: "habit",
      id: habit.id,
      action: habit.action,
      miniAction: habit.miniAction,
      anchor: habit.anchor,
      state: status.state,
      streak: status.streak,
      check: status.todayCheck,
      weekProgress: status.weekProgress,
      recoveryHint: status.state === "recovery" && status.todayCheck === null,
    });
  }
  for (const planned of result.tasks) {
    const task = tasksById.get(planned.id);
    if (!task) continue;
    push(planned.dayPart, { kind: "task", id: task.id, title: task.title, done: planned.done });
  }

  const sections = DAY_PARTS.flatMap((dayPart) => {
    const items = byPart.get(dayPart);
    return items ? [{ dayPart, items }] : [];
  });
  const items = sections.flatMap((s) => s.items);
  const done = items.filter((i) => (i.kind === "habit" ? i.check !== null : i.done)).length;
  return { sections, total: items.length, done };
}

export type CheckGesture = "tap" | "long_press";

/**
 * FR-HAB-05: тап ставит полную отметку или снимает любую, долгое нажатие
 * ставит двухминутную (в том числе вместо полной).
 */
export function nextCheck(current: CheckKind | null, gesture: CheckGesture): CheckKind | null {
  if (gesture === "long_press") return "mini";
  return current === null ? "full" : null;
}
