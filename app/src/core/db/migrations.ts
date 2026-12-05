// Миграции схемы. Версия 1 — первая, шагов нет. Каждое изменение схемы:
// поднять SCHEMA_VERSION в schema.ts и добавить сюда шаг toVersion: N.
import { schemaMigrations } from "@nozbe/watermelondb/Schema/migrations";

export const migrations = schemaMigrations({ migrations: [] });
