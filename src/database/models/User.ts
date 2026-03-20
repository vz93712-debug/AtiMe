import { Model } from "@nozbe/watermelondb";
import {
  field,
  date,
  readonly,
  relation,
  children,
  text,
} from "@nozbe/watermelondb/decorators";

export default class User extends Model {
  static table = "users";

  @text("ref_code") refCode!: string;
  @relation("users", "invited_by_id") invitedBy!: any;
  @text("username") username!: string;
  @text("email") email!: string;
  @text("icon_text") iconText?: string;
  @field("icon_color") iconColor?: number;

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;

  @children("goals") goals!: any;
  @children("tasks") tasks!: any;
}
