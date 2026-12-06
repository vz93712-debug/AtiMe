import { Q } from "@nozbe/watermelondb";

import { SCHEMA_VERSION } from "../../core/db";
import { HabitEngine } from "../../core/engine";
import { UUID_V7_RE } from "../../core/id";
import { getDatabase, modelClasses } from "../../entities/database";
import type { Habit } from "../../entities/habit";
import { createSettingsRepo } from "../../entities/settings";

export interface DbCheckReport {
  schemaVersion: number;
  timezone: string;
  dayStart: string;
  settingsIdIsUuidV7: boolean;
  /** Число живых строк в каждой таблице схемы. */
  counts: { table: string; rows: number }[];
  /** Живые привычки, включая архив: ссылки на редактор. */
  habits: { id: string; action: string }[];
}

/** Открывает нативную БД, создаёт настройки и считает строки в таблицах. */
export async function runDbCheck(): Promise<DbCheckReport> {
  const db = getDatabase();
  const settings = await createSettingsRepo(db).ensure(
    HabitEngine.deviceTimezone(),
  );
  const counts = await Promise.all(
    modelClasses.map(async (m) => ({
      table: m.table,
      rows: await db
        .get(m.table)
        .query(Q.where("deleted_at", null))
        .fetchCount(),
    })),
  );
  const habits = await db
    .get<Habit>("habits")
    .query(Q.where("deleted_at", null))
    .fetch();
  return {
    schemaVersion: SCHEMA_VERSION,
    timezone: settings.timezone,
    dayStart: settings.dayStart,
    settingsIdIsUuidV7: UUID_V7_RE.test(settings.id),
    counts,
    habits: habits.map((h) => ({ id: h.id, action: h.action })),
  };
}
