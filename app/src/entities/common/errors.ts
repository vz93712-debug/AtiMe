// Ошибки репозиториев с устойчивым кодом: UI показывает текст по коду,
// а не по сообщению.
export type RepoErrorCode =
  | "not_found"
  | "text_length"
  | "invalid_date"
  | "invalid_value"
  | "invalid_schedule"
  | "start_in_future"
  | "too_many_identities"
  | "pause_open"
  | "pause_not_open"
  | "pause_overlap";

export class RepoError extends Error {
  constructor(
    readonly code: RepoErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "RepoError";
  }
}
