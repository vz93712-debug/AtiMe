import { Model } from "@nozbe/watermelondb";
import { date, readonly, relation, text, field } from "@nozbe/watermelondb/decorators";

export default class GoalMember extends Model {
  static table = "goal_members";

  @field("goal_id") goalId!: string;
  @field("user_id") userId!: string;

  @relation("goals", "goal_id") goal!: any;
  @relation("users", "user_id") user!: any;
  @text("role") role!: string; // owner, editor, viewer
  @date("joined_at") joinedAt!: Date;

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;
}
