import { Model } from "@nozbe/watermelondb";
import { field, readonly, text } from "@nozbe/watermelondb/decorators";

import type { DayPart, LocalDate, TaskStatus } from "../../core/domain";

/** Разовое дело без расписания (DOC-04 §2, tasks). */
export class Task extends Model {
  static table = "tasks";

  @text("title") title!: string;
  @text("note") note!: string | null;
  @field("status") status!: TaskStatus;
  @field("planned_date") plannedDate!: LocalDate | null;
  @field("day_part") dayPart!: DayPart | null;
  @field("done_at") doneAt!: number | null;
  @field("position") position!: number;
  @readonly @field("created_at") createdAt!: number;
  @readonly @field("updated_at") updatedAt!: number;
  @field("deleted_at") deletedAt!: number | null;
}
