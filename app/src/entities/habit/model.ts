import { Model } from "@nozbe/watermelondb";
import { field, json, readonly, text } from "@nozbe/watermelondb/decorators";

import type { DayPart, LocalDate, Schedule } from "../../core/domain";

/** Привычка (DOC-04 §2, habits). Расписание — в истории HabitSchedule. */
export class Habit extends Model {
  static table = "habits";

  @field("identity_id") identityId!: string;
  @text("action") action!: string;
  @text("mini_action") miniAction!: string;
  @text("anchor") anchor!: string | null;
  @field("day_part") dayPart!: DayPart;
  @field("start_date") startDate!: LocalDate;
  @field("position") position!: number;
  @field("archived_at") archivedAt!: number | null;
  @readonly @field("created_at") createdAt!: number;
  @readonly @field("updated_at") updatedAt!: number;
  @field("deleted_at") deletedAt!: number | null;
}

// Форма проверяется типами; правила — HabitEngine.validateSchedule перед
// записью в репозитории (schedules.ts), в БД лежит каноническая форма.
const asSchedule = (raw: unknown): Schedule => raw as Schedule;

/** Запись истории расписаний (R-SCH-3): действует с fromDate до следующей. */
export class HabitSchedule extends Model {
  static table = "habit_schedules";

  @field("habit_id") habitId!: string;
  @json("schedule", asSchedule) schedule!: Schedule;
  @field("from_date") fromDate!: LocalDate;
  @readonly @field("created_at") createdAt!: number;
  @readonly @field("updated_at") updatedAt!: number;
  @field("deleted_at") deletedAt!: number | null;
}

/** Пауза: даты from…to включительно, to = null — пауза идёт. */
export class HabitPause extends Model {
  static table = "habit_pauses";

  @field("habit_id") habitId!: string;
  @field("from_date") fromDate!: LocalDate;
  @field("to_date") toDate!: LocalDate | null;
  @readonly @field("created_at") createdAt!: number;
  @readonly @field("updated_at") updatedAt!: number;
  @field("deleted_at") deletedAt!: number | null;
}
