// Нативный адаптер SQLite (JSI). В тестах вместо него LokiJS в памяти.
import SQLiteAdapter from "@nozbe/watermelondb/adapters/sqlite";

import { migrations } from "./migrations";
import { schema } from "./schema";

/**
 * Новое имя файла: база v1 (atime.db) на устройствах остаётся нетронутой
 * и не мешает схеме v2. Переносить из неё нечего (DOC-07, R5).
 */
export const DB_NAME = "atime_v2";

export function createSqliteAdapter(
  onSetUpError: (error: Error) => void,
): SQLiteAdapter {
  return new SQLiteAdapter({
    dbName: DB_NAME,
    schema,
    migrations,
    jsi: true,
    onSetUpError,
  });
}
