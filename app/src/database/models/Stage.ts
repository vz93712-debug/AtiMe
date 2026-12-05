import { Model, Q } from "@nozbe/watermelondb";
import {
  field,
  date,
  readonly,
  text,
  lazy,
} from "@nozbe/watermelondb/decorators";

export default class Stage extends Model {
  static table = "stages";

  @field("goal_id") goalId!: string;

  @text("text") text!: string;
  @field("is_completed") isCompleted!: boolean;
  @field("order") order!: number;

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;

  // ИСПРАВЛЕНО: Заменили @children на @lazy прямой запрос
  @lazy tasks = this.collections
    .get("tasks")
    .query(Q.where("stage_id", this.id));
}
