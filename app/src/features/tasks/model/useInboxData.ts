// Данные инбокса: открытые задачи из WatermelonDB (FE-8) → выборка движка.
// Любая запись в задачи перерисовывает экран сама.
import type { Database } from "@nozbe/watermelondb";
import { useMemo } from "react";

import type { LocalDate } from "../../../core/domain";
import { EngineError, HabitEngine } from "../../../core/engine";
import { getDatabase } from "../../../entities/database";
import { useCurrentDay } from "../../../entities/settings";
import { createTaskRepo } from "../../../entities/task";
import { mapSubscribable, useObservable } from "../../../shared/lib";
import { buildInboxView, type InboxView, type TaskSnapshot } from "./inbox";

export type InboxData =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; today: LocalDate; view: InboxView };

// Колонки, изменение которых меняет инбокс: без них WatermelonDB сообщает
// только о появлении и исчезновении строк.
export const TASK_COLUMNS = ["title", "status", "planned_date", "day_part", "position"];

export function snapshot(t: TaskSnapshot): TaskSnapshot {
  return {
    id: t.id,
    title: t.title,
    status: t.status,
    plannedDate: t.plannedDate,
    dayPart: t.dayPart,
    position: t.position,
  };
}

export function useInboxData(db: Database = getDatabase()): InboxData {
  const repo = useMemo(() => createTaskRepo(db), [db]);
  const today = useCurrentDay(db);
  const tasks = useObservable(
    () => mapSubscribable(repo.queryOpen().observeWithColumns(TASK_COLUMNS), (rows) => rows.map(snapshot)),
    [repo],
  );

  return useMemo((): InboxData => {
    if (today === null || !tasks) return { status: "loading" };
    try {
      return { status: "ready", today, view: buildInboxView(tasks, today, HabitEngine.inbox) };
    } catch (err: unknown) {
      if (err instanceof EngineError) return { status: "error", message: err.message };
      throw err;
    }
  }, [today, tasks]);
}

/** Сколько задач в инбоксе: для подписи вкладки. null — ещё не посчитано. */
export function useInboxCount(db: Database = getDatabase()): number | null {
  const data = useInboxData(db);
  return data.status === "ready" ? data.view.total : null;
}
