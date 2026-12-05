// БД приложения: открывается при первом обращении, одна на процесс.
import type { Database } from "@nozbe/watermelondb";

import { createSqliteAdapter } from "../../core/db/adapter";
import { installUuidV7Generator } from "../../core/id-generator";
import { createDatabase } from "./create";

let instance: Database | null = null;

export function getDatabase(): Database {
  if (instance === null) {
    installUuidV7Generator();
    instance = createDatabase(
      createSqliteAdapter((error) => {
        console.error("[db] не удалось открыть базу", error);
      }),
    );
  }
  return instance;
}

export { createDatabase, modelClasses } from "./create";
