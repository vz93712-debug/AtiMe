import { SCHEMA_VERSION, schema } from "..";

// DOC-04 §2 и решение R-SCH-3: семь таблиц и история расписаний.
const TABLES = [
  "identities",
  "habits",
  "habit_schedules",
  "habit_pauses",
  "habit_checks",
  "tasks",
  "weekly_reviews",
  "settings",
];

describe("схема БД v1", () => {
  test("версия 1 и ровно таблицы DOC-04", () => {
    expect(SCHEMA_VERSION).toBe(1);
    expect(schema.version).toBe(1);
    expect(Object.keys(schema.tables).sort()).toEqual([...TABLES].sort());
  });

  test.each(TABLES)(
    "%s: общие поля created_at, updated_at, deleted_at",
    (table) => {
      const columns = schema.tables[table]?.columns ?? {};
      expect(columns.created_at?.type).toBe("number");
      expect(columns.updated_at?.type).toBe("number");
      expect(columns.deleted_at).toMatchObject({
        type: "number",
        isOptional: true,
      });
    },
  );

  test("внешние ключи проиндексированы", () => {
    for (const table of ["habit_schedules", "habit_pauses", "habit_checks"]) {
      expect(schema.tables[table]?.columns.habit_id?.isIndexed).toBe(true);
    }
    expect(schema.tables.habits?.columns.identity_id?.isIndexed).toBe(true);
  });

  test("у привычки нет поля schedule: история в habit_schedules (R-SCH-3)", () => {
    expect(schema.tables.habits?.columns.schedule).toBeUndefined();
    expect(schema.tables.habit_schedules?.columns.from_date?.type).toBe(
      "string",
    );
  });
});
