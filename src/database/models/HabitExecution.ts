import { Model } from "@nozbe/watermelondb";
import { date, readonly, relation, text } from "@nozbe/watermelondb/decorators";

export default class HabitExecution extends Model {
  static table = "habit_executions";

  @relation("tasks", "task_id") task!: any;

  @text("task_id") taskId!: string;

  @date("execution_date") executionDate!: Date;
  @text("status") status!: string; // 'done' или 'skipped'

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;
}
