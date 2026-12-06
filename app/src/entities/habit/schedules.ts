// История расписаний привычки (R-SCH-3, DOC-04 §2 habit_schedules).
// Правила расписания проверяет только движок (FE-4): репозиторий берёт
// у него каноническую форму и пишет её.
import { Q, type Database, type Query } from "@nozbe/watermelondb";

import { HabitEngine } from "../../core/engine";
import type { LocalDate, Schedule } from "../../core/domain";
import { RepoError } from "../common";
import { HabitSchedule } from "./model";

/** Проверка и приведение расписания; бросает, если расписание неверное. */
export type ScheduleValidator = (schedule: Schedule) => Schedule;

export const engineScheduleValidator: ScheduleValidator = (schedule) =>
  HabitEngine.validateSchedule(schedule);

const sameSchedule = (a: Schedule, b: Schedule): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

export function createScheduleOps(db: Database, validate: ScheduleValidator) {
  const schedules = db.get<HabitSchedule>(HabitSchedule.table);
  const notDeleted = Q.where("deleted_at", null);

  function schedulesOf(habitId: string): Query<HabitSchedule> {
    return schedules.query(
      Q.where("habit_id", habitId),
      notDeleted,
      Q.sortBy("from_date", Q.asc),
    );
  }

  return {
    schedulesOf,

    /** Каноническая форма от движка; ошибка движка — RepoError invalid_schedule. */
    canonical(schedule: Schedule): Schedule {
      try {
        return validate(schedule);
      } catch (err: unknown) {
        if (err instanceof Error) {
          throw new RepoError("invalid_schedule", err.message);
        }
        throw err;
      }
    },

    /** Первая запись расписания: действует со дня старта привычки. */
    prepareFirst(habitId: string, schedule: Schedule, from: LocalDate): HabitSchedule {
      return schedules.prepareCreate((r) => {
        r.habitId = habitId;
        r.schedule = schedule;
        r.fromDate = from;
        r.deletedAt = null;
      });
    },

    /**
     * Вызывается внутри db.write. Новое расписание действует с from (сегодня),
     * прошлые дни не пересчитываются. Повторная смена в тот же день правит
     * сегодняшнюю запись; возврат к прежнему расписанию её убирает.
     */
    async apply(habitId: string, schedule: Schedule, from: LocalDate, nowMs: number): Promise<void> {
      const history = await schedulesOf(habitId).fetch();
      const latest = history[history.length - 1];
      if (latest && sameSchedule(latest.schedule, schedule)) return;
      if (latest?.fromDate === from) {
        const previous = history[history.length - 2];
        await latest.update((r) => {
          if (previous && sameSchedule(previous.schedule, schedule)) {
            r.deletedAt = nowMs;
          } else {
            r.schedule = schedule;
          }
        });
        return;
      }
      await schedules.create((r) => {
        r.habitId = habitId;
        r.schedule = schedule;
        r.fromDate = from;
        r.deletedAt = null;
      });
    },
  };
}
