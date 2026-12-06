// Данные листа задачи: сама задача (живая выборка) и текущий день.
import type { Database } from "@nozbe/watermelondb";
import { useMemo } from "react";

import type { LocalDate } from "../../../core/domain";
import { HabitEngine } from "../../../core/engine";
import { getDatabase } from "../../../entities/database";
import { useCurrentDay } from "../../../entities/settings";
import { createTaskRepo } from "../../../entities/task";
import { mapSubscribable, useObservable } from "../../../shared/lib";
import type { TaskSnapshot } from "./inbox";
import { snapshot, TASK_COLUMNS } from "./useInboxData";

export type TaskData =
  | { status: "loading" }
  | { status: "not_found" }
  | { status: "ready"; today: LocalDate; task: TaskSnapshot; overdue: boolean };

export function useTaskData(taskId: string, db: Database = getDatabase()): TaskData {
  const repo = useMemo(() => createTaskRepo(db), [db]);
  const today = useCurrentDay(db);
  const rows = useObservable(
    () => mapSubscribable(repo.queryById(taskId).observeWithColumns(TASK_COLUMNS), (found) => found.map(snapshot)),
    [repo, taskId],
  );

  return useMemo((): TaskData => {
    if (!rows || today === null) return { status: "loading" };
    const [task] = rows;
    if (!task) return { status: "not_found" };
    // Просрочена ли задача, решает то же правило движка, что и инбокс (R-INB-1)
    const overdue = task.plannedDate !== null && HabitEngine.inbox([task], today).length > 0;
    return { status: "ready", today, task, overdue };
  }, [rows, today]);
}
