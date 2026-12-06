// Действия с задачей (FR-TSK-02, FR-TSK-04). Каждое — одна транзакция
// репозитория (FE-5); итог и «Отменить» — в тосте, ошибка — тоже тостом.
import type { Database } from "@nozbe/watermelondb";
import { useMemo } from "react";

import type { DayPart, LocalDate } from "../../../core/domain";
import { getDatabase } from "../../../entities/database";
import { createTaskRepo } from "../../../entities/task";
import { dayMonth } from "../../../shared/i18n/dates";
import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { showToast } from "../../../shared/ui";

const t = ru.task;

export interface TaskActions {
  /** FR-TSK-01: задача одной строкой в инбокс. true — создана. */
  add(title: string): Promise<boolean>;
  /** true — записано. */
  plan(id: string, date: LocalDate, dayPart: DayPart): Promise<boolean>;
  toInbox(id: string): Promise<boolean>;
  complete(id: string): Promise<boolean>;
  reopen(id: string): Promise<boolean>;
  cancel(id: string): Promise<boolean>;
  /** Мягкое удаление, «Отменить» 5 секунд. */
  remove(id: string): Promise<boolean>;
}

async function guarded(action: () => Promise<unknown>): Promise<boolean> {
  try {
    await action();
    return true;
  } catch (err: unknown) {
    console.error("[tasks] запись не удалась", err);
    showToast({ message: t.saveError });
    return false;
  }
}

export function useTaskActions(db: Database = getDatabase()): TaskActions {
  return useMemo(() => {
    const repo = createTaskRepo(db);

    /** Записать и показать итог; undo — обратное действие для «Отменить». */
    async function run(action: () => Promise<unknown>, message: string, undo?: () => Promise<unknown>) {
      const ok = await guarded(action);
      if (!ok) return false;
      showToast(
        undo
          ? { message, actionLabel: ru.common.undo, onAction: () => void guarded(undo) }
          : { message },
      );
      return true;
    }

    return {
      add: (title) => run(() => repo.create({ title: title.trim() }), ru.today.quickAdd.added),
      plan: (id, date, dayPart) =>
        run(
          () => repo.plan(id, date, dayPart),
          format(t.plannedToast, { date: dayMonth(date), dayPart: ru.dayParts[dayPart].toLowerCase() }),
        ),
      toInbox: (id) => run(() => repo.plan(id, null, null), t.toInboxToast),
      complete: (id) => run(() => repo.complete(id), t.completedToast, () => repo.reopen(id)),
      reopen: (id) => run(() => repo.reopen(id), t.reopenedToast),
      cancel: (id) => run(() => repo.cancel(id), t.cancelledToast, () => repo.reopen(id)),
      remove: (id) => run(() => repo.remove(id), t.removedToast, () => repo.restore(id)),
    };
  }, [db]);
}
