import { Model } from "@nozbe/watermelondb";
import { date, readonly, field, text } from "@nozbe/watermelondb/decorators";

// Экспортируем тип, чтобы потом использовать его в UI-компонентах
export type MaterialType = "link" | "video" | "note" | "book" | "file";

export default class Material extends Model {
  static table = "materials";

  @field("owner_id") ownerId!: string;

  @text("title") title!: string;
  @text("text") text?: string;

  // Теперь TypeScript знает, что сюда нельзя записать любую строку
  @text("type") type!: MaterialType;
  @text("source") source?: string;

  @field("shared_by_id") sharedById?: string;

  @readonly @date("created_at") createdAt!: Date;
  @readonly @date("updated_at") updatedAt!: Date;
}
