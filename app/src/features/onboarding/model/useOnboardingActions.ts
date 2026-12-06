// Записи онбординга: идентичность первого шага и выбор напоминаний.
// Каждая — транзакция репозитория (FE-5), ошибка — тост.
import type { Database } from "@nozbe/watermelondb";
import { useMemo } from "react";

import { HabitEngine } from "../../../core/engine";
import { getDatabase } from "../../../entities/database";
import { createIdentityRepo } from "../../../entities/identity";
import { createSettingsRepo } from "../../../entities/settings";
import { ru } from "../../../shared/i18n/ru";
import { showToast } from "../../../shared/ui";

export interface OnboardingActions {
  /**
   * Создаёт идентичность; если она уже создана на этом шаге (вернулись
   * назад), переименовывает. id или null при ошибке.
   */
  saveIdentity(title: string, existingId: string | null): Promise<string | null>;
  setReminders(enabled: boolean): Promise<void>;
}

export function useOnboardingActions(db: Database = getDatabase()): OnboardingActions {
  return useMemo(() => {
    const identities = createIdentityRepo(db);
    const settings = createSettingsRepo(db);
    return {
      async saveIdentity(title, existingId) {
        try {
          if (existingId !== null) {
            await identities.rename(existingId, title);
            return existingId;
          }
          return (await identities.create(title)).id;
        } catch (err: unknown) {
          console.error("[onboarding] идентичность не сохранена", err);
          showToast({ message: ru.onboarding.saveError });
          return null;
        }
      },
      async setReminders(enabled) {
        try {
          await settings.ensure(HabitEngine.deviceTimezone());
          await settings.update({ remindersEnabled: enabled });
        } catch (err: unknown) {
          // Не блокирует онбординг (FR-ONB-03): настройку можно поменять позже
          console.error("[onboarding] напоминания не сохранены", err);
        }
      },
    };
  }, [db]);
}
