import { Model } from "@nozbe/watermelondb";
import { field, json, readonly, text } from "@nozbe/watermelondb/decorators";

import type { LocalDate, Votes } from "../../core/domain";

const asVotes = (raw: unknown): Votes =>
  raw !== null && typeof raw === "object" ? (raw as Votes) : {};

/** Недельный обзор (DOC-04 §2, weekly_reviews). */
export class WeeklyReview extends Model {
  static table = "weekly_reviews";

  @field("week_start") weekStart!: LocalDate;
  @text("helped") helped!: string | null;
  @text("hindered") hindered!: string | null;
  @text("simplify") simplify!: string | null;
  @json("votes", asVotes) votes!: Votes;
  @readonly @field("created_at") createdAt!: number;
  @readonly @field("updated_at") updatedAt!: number;
  @field("deleted_at") deletedAt!: number | null;
}
