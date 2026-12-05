// Паузы привычки (DOC-04 §2, habit_pauses): интервалы не пересекаются,
// открытая пауза (to_date = null) у привычки одна.
import { Q, type Database, type Query } from "@nozbe/watermelondb";

import type { Clock } from "../../core/clock";
import type { LocalDate } from "../../core/domain";
import { RepoError, isBefore, requireDate } from "../common";
import { HabitPause, type Habit } from "./model";

export function createPauseOps(
  db: Database,
  clock: Clock,
  findHabit: (id: string) => Promise<Habit>,
) {
  const pauses = db.get<HabitPause>(HabitPause.table);
  const notDeleted = Q.where("deleted_at", null);

  function pausesOf(habitId: string): Query<HabitPause> {
    return pauses.query(
      Q.where("habit_id", habitId),
      notDeleted,
      Q.sortBy("from_date", Q.asc),
    );
  }

  return {
    pausesOf,

    /** Ставит привычку на паузу с fromDate включительно. */
    async pause(habitId: string, fromDate: LocalDate): Promise<HabitPause> {
      const from = requireDate("from_date", fromDate);
      return db.write(async () => {
        await findHabit(habitId);
        const existing = await pausesOf(habitId).fetch();
        if (existing.some((p) => p.toDate === null)) {
          throw new RepoError(
            "pause_open",
            `у привычки ${habitId} уже идёт пауза`,
          );
        }
        const last = existing[existing.length - 1];
        if (last?.toDate != null && !isBefore(last.toDate, from)) {
          throw new RepoError(
            "pause_overlap",
            `пауза с ${from} пересекается с паузой до ${last.toDate}`,
          );
        }
        return pauses.create((r) => {
          r.habitId = habitId;
          r.fromDate = from;
          r.toDate = null;
          r.deletedAt = null;
        });
      });
    },

    /**
     * Завершает открытую паузу: toDate — последний день паузы (его считает
     * движок). Если toDate раньше начала, паузы не было, и запись удаляется.
     */
    async resume(habitId: string, toDate: LocalDate): Promise<void> {
      const to = requireDate("to_date", toDate);
      await db.write(async () => {
        await findHabit(habitId);
        const [open] = await pauses
          .query(
            Q.where("habit_id", habitId),
            Q.where("to_date", null),
            notDeleted,
          )
          .fetch();
        if (!open)
          throw new RepoError(
            "pause_not_open",
            `у привычки ${habitId} нет паузы`,
          );
        await open.update((r) => {
          if (isBefore(to, r.fromDate)) {
            r.deletedAt = clock.nowMs();
          } else {
            r.toDate = to;
          }
        });
      });
    },
  };
}
