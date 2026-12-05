// Настройки (FE-5): одна запись на устройство, создаётся при первом чтении.
import { Q, type Database, type Query } from "@nozbe/watermelondb";

import {
  DEFAULT_DAY_START,
  DEFAULT_PART_TIMES,
  THEMES,
  type PartTimes,
  type Theme,
} from "../../core/domain";
import { RepoError, requireHhMm, requireOneOf, requireText } from "../common";
import { Settings } from "./model";

export type SettingsPatch = Partial<{
  timezone: string;
  dayStart: string;
  partTimes: PartTimes;
  theme: Theme;
  remindersEnabled: boolean;
}>;

function cleanPartTimes(value: PartTimes): PartTimes {
  return {
    morning: requireHhMm("part_times.morning", value.morning),
    afternoon: requireHhMm("part_times.afternoon", value.afternoon),
    evening: requireHhMm("part_times.evening", value.evening),
  };
}

export function createSettingsRepo(db: Database) {
  const settings = db.get<Settings>(Settings.table);
  const notDeleted = Q.where("deleted_at", null);

  async function current(): Promise<Settings | null> {
    const [first] = await settings
      .query(notDeleted, Q.sortBy("created_at", Q.asc))
      .fetch();
    return first ?? null;
  }

  return {
    current,

    /** Реактивный запрос для UI; пустой, пока не вызван ensure. */
    query(): Query<Settings> {
      return settings.query(
        notDeleted,
        Q.sortBy("created_at", Q.asc),
        Q.take(1),
      );
    },

    /**
     * Возвращает настройки, при первом запуске создаёт их по умолчанию.
     * Пояс устройства передаёт вызывающий (HabitEngine.deviceTimezone).
     */
    async ensure(deviceTimezone: string): Promise<Settings> {
      const timezone = requireText("timezone", deviceTimezone, 1, 64);
      return db.write(async () => {
        const existing = await current();
        if (existing) return existing;
        return settings.create((r) => {
          r.timezone = timezone;
          r.dayStart = DEFAULT_DAY_START;
          r.partTimes = DEFAULT_PART_TIMES;
          r.theme = "system";
          r.remindersEnabled = false;
          r.deletedAt = null;
        });
      });
    },

    async update(patch: SettingsPatch): Promise<void> {
      const timezone =
        patch.timezone === undefined
          ? undefined
          : requireText("timezone", patch.timezone, 1, 64);
      const dayStart =
        patch.dayStart === undefined
          ? undefined
          : requireHhMm("day_start", patch.dayStart);
      const partTimes =
        patch.partTimes === undefined
          ? undefined
          : cleanPartTimes(patch.partTimes);
      const theme =
        patch.theme === undefined
          ? undefined
          : requireOneOf("theme", patch.theme, THEMES);
      await db.write(async () => {
        const existing = await current();
        if (!existing)
          throw new RepoError("not_found", "настройки ещё не созданы");
        await existing.update((r) => {
          if (timezone !== undefined) r.timezone = timezone;
          if (dayStart !== undefined) r.dayStart = dayStart;
          if (partTimes !== undefined) r.partTimes = partTimes;
          if (theme !== undefined) r.theme = theme;
          if (patch.remindersEnabled !== undefined)
            r.remindersEnabled = patch.remindersEnabled;
        });
      });
    },
  };
}

export type SettingsRepo = ReturnType<typeof createSettingsRepo>;
