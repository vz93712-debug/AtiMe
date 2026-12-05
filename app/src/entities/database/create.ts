// Сборка БД из схемы core/db и моделей сущностей. Адаптер передаётся снаружи:
// SQLite (JSI) в приложении, LokiJS в памяти в тестах.
import { Database, type DatabaseAdapter } from "@nozbe/watermelondb";

import { HabitCheck } from "../check/model";
import { Habit, HabitPause, HabitSchedule } from "../habit/model";
import { Identity } from "../identity/model";
import { WeeklyReview } from "../review/model";
import { Settings } from "../settings/model";
import { Task } from "../task/model";

export const modelClasses = [
  Identity,
  Habit,
  HabitSchedule,
  HabitPause,
  HabitCheck,
  Task,
  WeeklyReview,
  Settings,
];

export function createDatabase(adapter: DatabaseAdapter): Database {
  return new Database({ adapter, modelClasses });
}
