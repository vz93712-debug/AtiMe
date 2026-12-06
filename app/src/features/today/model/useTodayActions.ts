// Действия экрана «Сегодня»: каждая запись — одна транзакция репозитория
// (FE-5). Ошибка не роняет экран, а показывается тостом.
import type { Database } from "@nozbe/watermelondb";
import { useMemo } from "react";

import type { LocalDate } from "../../../core/domain";
import { createCheckRepo } from "../../../entities/check";
import { getDatabase } from "../../../entities/database";
import { createTaskRepo } from "../../../entities/task";
import { ru } from "../../../shared/i18n/ru";
import { showToast } from "../../../shared/ui";
import { nextCheck, type CheckGesture, type TodayHabitItem, type TodayTaskItem } from "./view";

export interface TodayActions {
  checkHabit(item: TodayHabitItem, gesture: CheckGesture): Promise<void>;
  toggleTask(item: TodayTaskItem): Promise<void>;
  /** FR-TSK-01: задача одной строкой уходит в инбокс. true — создана. */
  addTask(title: string): Promise<boolean>;
}

async function guarded(action: () => Promise<void>): Promise<boolean> {
  try {
    await action();
    return true;
  } catch (err: unknown) {
    console.error("[today] запись не удалась", err);
    showToast({ message: ru.today.saveError });
    return false;
  }
}

/**
 * date — показанный день; null, пока данные грузятся или день нельзя менять
 * (тогда отметки игнорируются, задачи и быстрый ввод работают).
 */
export function useTodayActions(date: LocalDate | null, db: Database = getDatabase()): TodayActions {
  return useMemo(() => {
    const checks = createCheckRepo(db);
    const tasks = createTaskRepo(db);
    return {
      async checkHabit(item, gesture) {
        if (date === null) return;
        const next = nextCheck(item.check, gesture);
        if (next === item.check) return;
        await guarded(() =>
          next === null ? checks.clear(item.id, date) : checks.set(item.id, date, next).then(() => undefined),
        );
      },
      async toggleTask(item) {
        await guarded(() => (item.done ? tasks.reopen(item.id) : tasks.complete(item.id)));
      },
      async addTask(title) {
        const ok = await guarded(() => tasks.create({ title: title.trim() }).then(() => undefined));
        if (ok) showToast({ message: ru.today.quickAdd.added });
        return ok;
      },
    };
  }, [db, date]);
}
