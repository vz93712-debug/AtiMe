// Модель инбокса (FR-TSK-03, R-INB-1): какие задачи в инбоксе и в каком
// порядке, решает движок; здесь снимки строк и раскладка на две группы.
import type { PlanTask } from "../../../core/engine";
import type { DayPart, LocalDate, TaskStatus } from "../../../core/domain";

/** Снимок строки задачи: поля, нужные экрану и движку. */
export interface TaskSnapshot {
  id: string;
  title: string;
  status: TaskStatus;
  plannedDate: LocalDate | null;
  dayPart: DayPart | null;
  position: number;
}

export interface InboxItem {
  id: string;
  title: string;
  /** День, на который задача была запланирована; null — без даты. */
  plannedDate: LocalDate | null;
}

export interface InboxView {
  overdue: InboxItem[];
  noDate: InboxItem[];
  total: number;
}

export type InboxRule = (tasks: readonly PlanTask[], today: LocalDate) => string[];

export function buildInboxView(tasks: readonly TaskSnapshot[], today: LocalDate, inbox: InboxRule): InboxView {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const plan: PlanTask[] = tasks.map(({ id, status, plannedDate, dayPart, position }) => ({
    id,
    status,
    plannedDate,
    dayPart,
    position,
  }));
  const view: InboxView = { overdue: [], noDate: [], total: 0 };
  for (const id of inbox(plan, today)) {
    const task = byId.get(id);
    if (!task) continue;
    const item = { id, title: task.title, plannedDate: task.plannedDate };
    (item.plannedDate === null ? view.noDate : view.overdue).push(item);
    view.total += 1;
  }
  return view;
}
