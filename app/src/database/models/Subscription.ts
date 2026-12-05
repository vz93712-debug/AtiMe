import { Model } from "@nozbe/watermelondb";
import {
  field,
  date,
  readonly,
  relation,
  children,
  text,
} from "@nozbe/watermelondb/decorators";

export default class Subscription extends Model {
  static table = "subscriptions";

  @relation("users", "user_id") user!: any;
  @text("plan") plan!: string; // monthly, yearly, lifetime
  @date("start_at") startAt!: Date;
  @date("end_at") endAt?: Date;
  @field("is_active") isActive!: boolean;

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;

  @children("payments") payments!: any;
}
