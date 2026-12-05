// Недельные обзоры (FE-5). Одна запись на неделю: week_start уникален.
// Что week_start — понедельник, проверит движок (R7).
import { Q, type Database } from "@nozbe/watermelondb";

import type { LocalDate, Votes } from "../../core/domain";
import { optionalText, requireDate } from "../common";
import { WeeklyReview } from "./model";

const ANSWER_MAX = 500;

export type ReviewAnswers = {
  helped?: string | null;
  hindered?: string | null;
  simplify?: string | null;
};

export function createReviewRepo(db: Database) {
  const reviews = db.get<WeeklyReview>(WeeklyReview.table);
  const notDeleted = Q.where("deleted_at", null);

  async function findByWeek(
    weekStart: LocalDate,
  ): Promise<WeeklyReview | null> {
    const [found] = await reviews
      .query(
        Q.where("week_start", requireDate("week_start", weekStart)),
        notDeleted,
      )
      .fetch();
    return found ?? null;
  }

  return {
    findByWeek,

    /** Сохраняет ответы и снимок голосов (R-VOT-1 считает движок). */
    async save(
      weekStart: LocalDate,
      answers: ReviewAnswers,
      votes: Votes,
    ): Promise<WeeklyReview> {
      const week = requireDate("week_start", weekStart);
      const helped = optionalText("helped", answers.helped, ANSWER_MAX);
      const hindered = optionalText("hindered", answers.hindered, ANSWER_MAX);
      const simplify = optionalText("simplify", answers.simplify, ANSWER_MAX);
      return db.write(async () => {
        const existing = await findByWeek(week);
        if (existing) {
          await existing.update((r) => {
            r.helped = helped;
            r.hindered = hindered;
            r.simplify = simplify;
            r.votes = votes;
          });
          return existing;
        }
        return reviews.create((r) => {
          r.weekStart = week;
          r.helped = helped;
          r.hindered = hindered;
          r.simplify = simplify;
          r.votes = votes;
          r.deletedAt = null;
        });
      });
    },
  };
}

export type ReviewRepo = ReturnType<typeof createReviewRepo>;
