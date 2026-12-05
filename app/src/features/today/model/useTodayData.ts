// Данные экрана «Сегодня»: реактивные запросы WatermelonDB (FE-8) → снимки →
// модель экрана через движок. Любая запись в БД перерисовывает экран сама.
import type { Database } from "@nozbe/watermelondb";
import { useEffect, useMemo } from "react";

import type { LocalDate } from "../../../core/domain";
import { EngineError, HabitEngine } from "../../../core/engine";
import { createCheckRepo } from "../../../entities/check";
import { getDatabase } from "../../../entities/database";
import { createHabitHistoryQueries, createHabitRepo } from "../../../entities/habit";
import { createSettingsRepo } from "../../../entities/settings";
import { createTaskRepo } from "../../../entities/task";
import { mapSubscribable, useObservable } from "../../../shared/lib";
import { ribbonDays, type RibbonDay } from "./ribbon";
import { useToday } from "./useToday";
import { buildTodayView, type TodayView } from "./view";

export interface TodayReady {
  status: "ready";
  /** Текущий локальный день */
  today: LocalDate;
  /** Показанный день: сегодня или выбранный в ленте */
  date: LocalDate;
  /** Можно ли менять отметки за показанный день (сегодня и вчера, FR-HAB-06) */
  editable: boolean;
  ribbon: RibbonDay[];
  view: TodayView;
}

export type TodayData = { status: "loading" } | { status: "error"; message: string } | TodayReady;

// Колонки, изменение которых должно перерисовать экран. Без них
// WatermelonDB сообщает только о появлении и исчезновении строк.
const HABIT_COLUMNS = ["action", "mini_action", "anchor", "day_part", "position", "start_date"];
const SCHEDULE_COLUMNS = ["schedule", "from_date"];
const PAUSE_COLUMNS = ["from_date", "to_date"];
const CHECK_COLUMNS = ["date", "kind"];
const TASK_COLUMNS = ["title", "status", "day_part", "position"];
const SETTINGS_COLUMNS = ["timezone", "day_start"];

/**
 * selected — день, выбранный в ленте; null — сегодня. Выбор старше ленты
 * (после смены дня) сбрасывается на сегодня.
 */
export function useTodayData(selected: LocalDate | null, db: Database = getDatabase()): TodayData {
  const repos = useMemo(
    () => ({
      settings: createSettingsRepo(db),
      habits: createHabitRepo(db),
      history: createHabitHistoryQueries(db),
      checks: createCheckRepo(db),
      tasks: createTaskRepo(db),
    }),
    [db],
  );

  useEffect(() => {
    repos.settings.ensure(HabitEngine.deviceTimezone()).catch((err: unknown) => {
      console.error("[today] настройки не созданы", err);
    });
  }, [repos]);

  const settings = useObservable(
    () =>
      mapSubscribable(repos.settings.query().observeWithColumns(SETTINGS_COLUMNS), (rows) => {
        const first = rows[0];
        return first ? { timezone: first.timezone, dayStart: first.dayStart } : null;
      }),
    [repos],
  );
  const today = useToday(settings ?? null);
  const ribbon = useMemo(() => (today === null ? null : ribbonDays(today, HabitEngine)), [today]);
  const date = selected !== null && ribbon?.some((d) => d.date === selected) ? selected : today;

  const habits = useObservable(
    () =>
      mapSubscribable(repos.habits.queryActive().observeWithColumns(HABIT_COLUMNS), (rows) =>
        rows.map((h) => ({
          id: h.id,
          action: h.action,
          miniAction: h.miniAction,
          anchor: h.anchor,
          dayPart: h.dayPart,
          position: h.position,
          startDate: h.startDate,
          archived: h.archivedAt !== null,
        })),
      ),
    [repos],
  );
  const schedules = useObservable(
    () =>
      mapSubscribable(repos.history.schedules().observeWithColumns(SCHEDULE_COLUMNS), (rows) =>
        rows.map((s) => ({ habitId: s.habitId, fromDate: s.fromDate, schedule: s.schedule })),
      ),
    [repos],
  );
  const pauses = useObservable(
    () =>
      mapSubscribable(repos.history.pauses().observeWithColumns(PAUSE_COLUMNS), (rows) =>
        rows.map((p) => ({ habitId: p.habitId, fromDate: p.fromDate, toDate: p.toDate })),
      ),
    [repos],
  );
  const checks = useObservable(
    () =>
      mapSubscribable(repos.checks.queryAll().observeWithColumns(CHECK_COLUMNS), (rows) =>
        rows.map((c) => ({ habitId: c.habitId, date: c.date, kind: c.kind })),
      ),
    [repos],
  );
  const tasks = useObservable(
    () =>
      date === null
        ? null
        : mapSubscribable(repos.tasks.queryPlannedOn(date).observeWithColumns(TASK_COLUMNS), (rows) =>
            rows.map((t) => ({
              id: t.id,
              title: t.title,
              status: t.status,
              plannedDate: t.plannedDate,
              dayPart: t.dayPart,
              position: t.position,
            })),
          ),
    [repos, date],
  );

  return useMemo((): TodayData => {
    if (today === null || date === null || !ribbon || !habits || !schedules || !pauses || !checks || !tasks) {
      return { status: "loading" };
    }
    try {
      const view = buildTodayView({ habits, schedules, pauses, checks, tasks }, date, HabitEngine.todayPlan);
      const editable = HabitEngine.canCheck(date, today);
      return { status: "ready", today, date, editable, ribbon, view };
    } catch (err: unknown) {
      if (err instanceof EngineError) return { status: "error", message: err.message };
      throw err;
    }
  }, [today, date, ribbon, habits, schedules, pauses, checks, tasks]);
}
