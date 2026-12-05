import { Model } from "@nozbe/watermelondb";
import { field, readonly } from "@nozbe/watermelondb/decorators";

import type { CheckKind, LocalDate } from "../../core/domain";

/** Отметка привычки за локальный день (DOC-04 §2, habit_checks). */
export class HabitCheck extends Model {
  static table = "habit_checks";

  @field("habit_id") habitId!: string;
  @field("date") date!: LocalDate;
  @field("kind") kind!: CheckKind;
  @readonly @field("created_at") createdAt!: number;
  @readonly @field("updated_at") updatedAt!: number;
  @field("deleted_at") deletedAt!: number | null;
}
