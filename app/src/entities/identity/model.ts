import { Model } from "@nozbe/watermelondb";
import { field, readonly, text } from "@nozbe/watermelondb/decorators";

/** Идентичность «Я — человек, который…» (DOC-04 §2, identities). */
export class Identity extends Model {
  static table = "identities";

  @text("title") title!: string;
  @field("position") position!: number;
  @field("archived_at") archivedAt!: number | null;
  @readonly @field("created_at") createdAt!: number;
  @readonly @field("updated_at") updatedAt!: number;
  @field("deleted_at") deletedAt!: number | null;
}
