import { Model, Q } from "@nozbe/watermelondb";
import {
  field,
  date,
  readonly,
  text,
  lazy,
} from "@nozbe/watermelondb/decorators";
import { map } from "rxjs/operators";

export default class Goal extends Model {
  static table = "goals";

  @field("owner_id") ownerId!: string;

  @text("text") text!: string;
  @text("description") description?: string | null;
  @date("datetime") datetime?: Date | null;

  @field("is_completed") isCompleted!: boolean;

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;

  @lazy stages = this.collections
    .get("stages")
    .query(Q.where("goal_id", this.id));
  @lazy tasks = this.collections
    .get("tasks")
    .query(Q.where("goal_id", this.id));
  @lazy members = this.collections
    .get("goal_members")
    .query(Q.where("goal_id", this.id));

  @lazy progressPercent = this.collections
    .get("tasks")
    .query(Q.where("goal_id", this.id))
    .observeWithColumns(["status"])
    .pipe(
      map((tasks: any[]) => {
        const total = tasks.length;
        if (total === 0) return 0;
        const completed = tasks.filter((t) => t.status === "completed").length;
        return Math.round((completed / total) * 100);
      }),
    );
}
