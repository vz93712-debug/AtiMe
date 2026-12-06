// История всех активных привычек разом: вход движка для экрана «Сегодня»
// (todayPlan считает стрик каждой привычки по всей её истории).
import { Q, type Database, type Query } from "@nozbe/watermelondb";

import { HabitPause, HabitSchedule } from "./model";

export function createHabitHistoryQueries(db: Database) {
  const notDeleted = Q.where("deleted_at", null);
  return {
    /** Все живые записи расписаний (R-SCH-3). */
    schedules(): Query<HabitSchedule> {
      return db.get<HabitSchedule>(HabitSchedule.table).query(notDeleted);
    },

    /** Все живые паузы. */
    pauses(): Query<HabitPause> {
      return db.get<HabitPause>(HabitPause.table).query(notDeleted);
    },
  };
}

export type HabitHistoryQueries = ReturnType<typeof createHabitHistoryQueries>;
