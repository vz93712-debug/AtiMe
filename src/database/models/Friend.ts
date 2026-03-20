import { Model } from "@nozbe/watermelondb";
import { date, readonly, relation, text, field } from "@nozbe/watermelondb/decorators";

export default class Friend extends Model {
  static table = "friends";

  // Добавляем прямые поля для записи ID
  @field("user_from_id") userFromId!: string;
  @field("user_to_id") userToId!: string;

  @relation("users", "user_from_id") userFrom!: any;
  @relation("users", "user_to_id") userTo!: any;
  @text("status") status!: string; // pending, accepted, rejected

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;
}
