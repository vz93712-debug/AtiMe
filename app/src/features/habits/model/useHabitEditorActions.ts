// Действия редактора привычки. Каждое — одна транзакция репозитория (FE-5),
// ошибка показывается тостом. «Сегодня» считает движок по настройкам.
import type { Database } from "@nozbe/watermelondb";
import { useMemo } from "react";

import { HabitEngine } from "../../../core/engine";
import type { LocalDate } from "../../../core/domain";
import { RepoError } from "../../../entities/common";
import { getDatabase } from "../../../entities/database";
import { createHabitRepo } from "../../../entities/habit";
import { createIdentityRepo } from "../../../entities/identity";
import { createSettingsRepo } from "../../../entities/settings";
import { ru } from "../../../shared/i18n/ru";
import { showToast } from "../../../shared/ui";
import { toSchedule, type HabitForm } from "./form";

const t = ru.habitEditor;

export interface HabitEditorActions {
  /** habitId = null — создать. true — сохранено. silent — без тоста об успехе (онбординг). */
  save(habitId: string | null, form: HabitForm, options?: { silent?: boolean }): Promise<boolean>;
  /** id новой идентичности; null — не создана. */
  addIdentity(title: string): Promise<string | null>;
  pause(habitId: string): Promise<void>;
  resume(habitId: string): Promise<void>;
  /** true — привычка в архиве (тост предлагает отменить). */
  archive(habitId: string): Promise<boolean>;
  unarchive(habitId: string): Promise<void>;
}

function errorMessage(err: unknown): string {
  if (err instanceof RepoError && err.code === "too_many_identities") return t.identity.tooMany;
  return t.saveError;
}

async function guarded(action: () => Promise<void>): Promise<boolean> {
  try {
    await action();
    return true;
  } catch (err: unknown) {
    console.error("[habit-editor] запись не удалась", err);
    showToast({ message: errorMessage(err) });
    return false;
  }
}

export function useHabitEditorActions(db: Database = getDatabase()): HabitEditorActions {
  return useMemo(() => {
    const habits = createHabitRepo(db);
    const identities = createIdentityRepo(db);
    const settings = createSettingsRepo(db);

    async function currentDay(): Promise<LocalDate> {
      const s = await settings.ensure(HabitEngine.deviceTimezone());
      return HabitEngine.today({ timezone: s.timezone, dayStart: s.dayStart });
    }

    async function unarchive(habitId: string): Promise<void> {
      if (await guarded(() => habits.unarchive(habitId))) showToast({ message: t.state.unarchivedToast });
    }

    return {
      async save(habitId, form, options = {}) {
        const { identityId, dayPart } = form;
        if (identityId === null || dayPart === null) return false;
        const fields = { identityId, dayPart, action: form.action, miniAction: form.miniAction, anchor: form.anchor };
        const ok = await guarded(async () => {
          const today = await currentDay();
          if (habitId === null) {
            await habits.create({ ...fields, schedule: toSchedule(form), startDate: today }, today);
          } else {
            await habits.edit(habitId, fields, toSchedule(form), today);
          }
        });
        if (ok && options.silent !== true) showToast({ message: habitId === null ? t.created : t.saved });
        return ok;
      },
      async addIdentity(title) {
        let id: string | null = null;
        await guarded(async () => {
          id = (await identities.create(title)).id;
        });
        return id;
      },
      async pause(habitId) {
        const ok = await guarded(async () => {
          await habits.pause(habitId, await currentDay());
        });
        if (ok) showToast({ message: t.state.pausedToast });
      },
      async resume(habitId) {
        // Последний день паузы — вчера: сегодня привычка снова в плане.
        const ok = await guarded(async () => {
          await habits.resume(habitId, HabitEngine.addDays(await currentDay(), -1));
        });
        if (ok) showToast({ message: t.state.resumedToast });
      },
      async archive(habitId) {
        const ok = await guarded(() => habits.archive(habitId));
        if (ok) {
          showToast({
            message: t.state.archived,
            actionLabel: ru.common.undo,
            onAction: () => void unarchive(habitId),
          });
        }
        return ok;
      },
      unarchive,
    };
  }, [db]);
}
