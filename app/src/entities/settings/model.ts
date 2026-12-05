import { Model } from "@nozbe/watermelondb";
import { field, json, readonly } from "@nozbe/watermelondb/decorators";

import {
  DEFAULT_PART_TIMES,
  type PartTimes,
  type Theme,
} from "../../core/domain";

const asPartTimes = (raw: unknown): PartTimes =>
  raw !== null && typeof raw === "object"
    ? (raw as PartTimes)
    : DEFAULT_PART_TIMES;

/** Настройки, ровно одна запись (DOC-04 §2, settings). */
export class Settings extends Model {
  static table = "settings";

  @field("timezone") timezone!: string;
  @field("day_start") dayStart!: string;
  @json("part_times", asPartTimes) partTimes!: PartTimes;
  @field("theme") theme!: Theme;
  @field("reminders_enabled") remindersEnabled!: boolean;
  @readonly @field("created_at") createdAt!: number;
  @readonly @field("updated_at") updatedAt!: number;
  @field("deleted_at") deletedAt!: number | null;
}
