// Схема локальной БД, версия 1 (DOC-04 §2, R5). Имена таблиц и полей
// совпадают с API и PostgreSQL (ERR-14). Моменты — мс UTC, даты — YYYY-MM-DD.
import { appSchema, tableSchema, type ColumnSchema } from "@nozbe/watermelondb";

/** Общие поля каждой таблицы. id (UUIDv7) WatermelonDB добавляет сам. */
const COMMON: ColumnSchema[] = [
  { name: "created_at", type: "number" },
  { name: "updated_at", type: "number" },
  { name: "deleted_at", type: "number", isOptional: true },
];

export const SCHEMA_VERSION = 1;

export const schema = appSchema({
  version: SCHEMA_VERSION,
  tables: [
    tableSchema({
      name: "identities",
      columns: [
        { name: "title", type: "string" },
        { name: "position", type: "number" },
        { name: "archived_at", type: "number", isOptional: true },
        ...COMMON,
      ],
    }),
    tableSchema({
      name: "habits",
      columns: [
        { name: "identity_id", type: "string", isIndexed: true },
        { name: "action", type: "string" },
        { name: "mini_action", type: "string" },
        { name: "anchor", type: "string", isOptional: true },
        { name: "day_part", type: "string" },
        { name: "start_date", type: "string" },
        { name: "position", type: "number" },
        { name: "archived_at", type: "number", isOptional: true },
        ...COMMON,
      ],
    }),
    // История расписаний (R-SCH-3): строка действует с from_date до следующей.
    tableSchema({
      name: "habit_schedules",
      columns: [
        { name: "habit_id", type: "string", isIndexed: true },
        { name: "schedule", type: "string" },
        { name: "from_date", type: "string" },
        ...COMMON,
      ],
    }),
    tableSchema({
      name: "habit_pauses",
      columns: [
        { name: "habit_id", type: "string", isIndexed: true },
        { name: "from_date", type: "string" },
        { name: "to_date", type: "string", isOptional: true },
        ...COMMON,
      ],
    }),
    tableSchema({
      name: "habit_checks",
      columns: [
        { name: "habit_id", type: "string", isIndexed: true },
        { name: "date", type: "string", isIndexed: true },
        { name: "kind", type: "string" },
        ...COMMON,
      ],
    }),
    tableSchema({
      name: "tasks",
      columns: [
        { name: "title", type: "string" },
        { name: "note", type: "string", isOptional: true },
        { name: "status", type: "string", isIndexed: true },
        {
          name: "planned_date",
          type: "string",
          isOptional: true,
          isIndexed: true,
        },
        { name: "day_part", type: "string", isOptional: true },
        { name: "done_at", type: "number", isOptional: true },
        { name: "position", type: "number" },
        ...COMMON,
      ],
    }),
    tableSchema({
      name: "weekly_reviews",
      columns: [
        { name: "week_start", type: "string", isIndexed: true },
        { name: "helped", type: "string", isOptional: true },
        { name: "hindered", type: "string", isOptional: true },
        { name: "simplify", type: "string", isOptional: true },
        { name: "votes", type: "string" },
        ...COMMON,
      ],
    }),
    tableSchema({
      name: "settings",
      columns: [
        { name: "timezone", type: "string" },
        { name: "day_start", type: "string" },
        { name: "part_times", type: "string" },
        { name: "theme", type: "string" },
        { name: "reminders_enabled", type: "boolean" },
        ...COMMON,
      ],
    }),
  ],
});
