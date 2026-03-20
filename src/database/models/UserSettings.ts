import { Model } from "@nozbe/watermelondb";
import {
  field,
  date,
  readonly,
  relation,
  text,
} from "@nozbe/watermelondb/decorators";

export default class UserSettings extends Model {
  static table = "user_settings";

  @relation("users", "user_id") user!: any;
  @field("default_quadrant") defaultQuadrant!: number;
  @field("enable_social_pushes") enableSocialPushes!: boolean;
  @field("enable_deadline_alerts") enableDeadlineAlerts!: boolean;
  @field("enable_daily_briefing") enableDailyBriefing!: boolean;
  @text("daily_briefing_time") dailyBriefingTime?: string;
  @text("theme") theme!: string;
  @text("start_screen") startScreen!: string;

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;
}
