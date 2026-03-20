import { Model } from "@nozbe/watermelondb";
import {
  field,
  date,
  readonly,
  relation,
  text,
} from "@nozbe/watermelondb/decorators";

export default class Payment extends Model {
  static table = "payments";

  @relation("users", "user_id") user!: any;
  @relation("subscriptions", "subscription_id") subscription?: any;

  @field("amount") amount!: number;
  @text("currency") currency!: string;
  @text("provider") provider!: string;
  @text("transaction_id") transactionId!: string;
  @text("status") status!: string; // pending, completed, failed, refunded

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;
}
