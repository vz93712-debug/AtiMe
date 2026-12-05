import { Model } from "@nozbe/watermelondb";
import {
  field,
  date,
  readonly,
  children,
  text,
} from "@nozbe/watermelondb/decorators";

export default class Task extends Model {
  static table = "tasks";

  // Прямые ID полей (Все UUID-ключи строго через @field)
  @field("goal_id") goalId?: string | null;
  @field("stage_id") stageId?: string | null;
  @field("owner_id") ownerId!: string;
  @field("assignee_id") assigneeId?: string | null;
  @field("group_id") groupId?: string | null; // 🔥 Добавили сюда для порядка

  // Основные поля
  @text("text") text!: string;
  @text("description") description?: string | null;
  @text("status") status!: string; // in_progress, completed, overdue
  @field("quadrant") quadrant!: number;
  @text("time_zone") timeZone?: string | null;
  @date("datetime") datetime?: Date | null;
  @field("is_deadline") isDeadline!: boolean;
  @field("order") order?: number | null;
  @text("cron") cron?: string | null;
  @field("is_material") isMaterial!: boolean;
  @field("current_streak") currentStreak!: number | null;

  // Системные поля
  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;

  // Дочерние элементы (исполнения привычек)
  @children("habit_executions") executions!: any;
}
