// Отметки привычек (FE-5). R-CHK-1: на пару (habit_id, date) одна живая отметка.
// Дубли после синхронизации разрешает движок (resolve_checks, R7).
import { Q, type Database, type Query } from "@nozbe/watermelondb";

import { systemClock, type Clock } from "../../core/clock";
import { CHECK_KINDS, type CheckKind, type LocalDate } from "../../core/domain";
import { RepoError, requireDate, requireOneOf } from "../common";
import type { Habit } from "../habit/model";
import { HabitCheck } from "./model";

export function createCheckRepo(db: Database, clock: Clock = systemClock) {
  const checks = db.get<HabitCheck>(HabitCheck.table);
  const notDeleted = Q.where("deleted_at", null);

  async function ensureHabit(habitId: string): Promise<void> {
    const count = await db
      .get<Habit>("habits")
      .query(Q.where("id", habitId), notDeleted)
      .fetchCount();
    if (count === 0)
      throw new RepoError("not_found", `habit ${habitId} не найдена`);
  }

  return {
    /** Отметки привычки по дате (вход движка для стрика, R-STR). */
    queryForHabit(habitId: string): Query<HabitCheck> {
      return checks.query(
        Q.where("habit_id", habitId),
        notDeleted,
        Q.sortBy("date", Q.asc),
      );
    },

    /** Все живые отметки: стрики на экране «Сегодня» считаются по истории. */
    queryAll(): Query<HabitCheck> {
      return checks.query(notDeleted);
    },

    /** Все отметки за день: экран «Сегодня». */
    queryForDate(date: LocalDate): Query<HabitCheck> {
      return checks.query(
        Q.where("date", requireDate("date", date)),
        notDeleted,
      );
    },

    /**
     * Ставит отметку или меняет её вид. Удалённую ранее отметку за тот же
     * день оживляет, а не создаёт вторую строку.
     */
    async set(
      habitId: string,
      date: LocalDate,
      kind: CheckKind,
    ): Promise<HabitCheck> {
      const day = requireDate("date", date);
      const k = requireOneOf("kind", kind, CHECK_KINDS);
      return db.write(async () => {
        await ensureHabit(habitId);
        const existing = await checks
          .query(
            Q.where("habit_id", habitId),
            Q.where("date", day),
            Q.sortBy("created_at", Q.asc),
          )
          .fetch();
        const [keep] = existing;
        if (keep) {
          await keep.update((r) => {
            r.kind = k;
            r.deletedAt = null;
          });
          return keep;
        }
        return checks.create((r) => {
          r.habitId = habitId;
          r.date = day;
          r.kind = k;
          r.deletedAt = null;
        });
      });
    },

    /** Снимает отметку (R-DEL-1: мягкое удаление). */
    async clear(habitId: string, date: LocalDate): Promise<void> {
      const day = requireDate("date", date);
      await db.write(async () => {
        const live = await checks
          .query(Q.where("habit_id", habitId), Q.where("date", day), notDeleted)
          .fetch();
        const now = clock.nowMs();
        await db.batch(
          ...live.map((c) =>
            c.prepareUpdate((r) => {
              r.deletedAt = now;
            }),
          ),
        );
      });
    },
  };
}

export type CheckRepo = ReturnType<typeof createCheckRepo>;
