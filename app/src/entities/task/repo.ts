// Задачи (FE-5). Инбокс (R-INB-1) — выборка движка из queryOpen, порядок
// задач на «Сегодня» тоже задаёт движок (todayPlan).
import { Q, type Database, type Query } from "@nozbe/watermelondb";

import { systemClock, type Clock } from "../../core/clock";
import {
  DAY_PARTS,
  type DayPart,
  type LocalDate,
  type TaskStatus,
} from "../../core/domain";
import {
  RepoError,
  optionalText,
  requireDate,
  requireOneOf,
  requireText,
} from "../common";
import { Task } from "./model";

const TITLE_MAX = 200;
const NOTE_MAX = 2000;

export type NewTask = {
  title: string;
  note?: string | null;
  plannedDate?: LocalDate | null;
  dayPart?: DayPart | null;
};

export type TaskPatch = Partial<NewTask>;

function cleanPlan(
  plannedDate: LocalDate | null | undefined,
): LocalDate | null {
  return plannedDate == null ? null : requireDate("planned_date", plannedDate);
}

function cleanDayPart(dayPart: DayPart | null | undefined): DayPart | null {
  return dayPart == null ? null : requireOneOf("day_part", dayPart, DAY_PARTS);
}

export function createTaskRepo(db: Database, clock: Clock = systemClock) {
  const tasks = db.get<Task>(Task.table);
  const notDeleted = Q.where("deleted_at", null);

  async function find(id: string): Promise<Task> {
    const [found] = await tasks.query(Q.where("id", id), notDeleted).fetch();
    if (!found) throw new RepoError("not_found", `task ${id} не найдена`);
    return found;
  }

  /** done_at заполнено только у done (DOC-04 §2). */
  async function setStatus(id: string, status: TaskStatus): Promise<void> {
    await db.write(async () => {
      const task = await find(id);
      await task.update((r) => {
        r.status = status;
        r.doneAt = status === "done" ? clock.nowMs() : null;
      });
    });
  }

  return {
    find,

    /** Одна задача для наблюдения; удалённая пропадает из выборки. */
    queryById(id: string): Query<Task> {
      return tasks.query(Q.where("id", id), notDeleted);
    },

    queryOpen(): Query<Task> {
      return tasks.query(
        notDeleted,
        Q.where("status", "open"),
        Q.sortBy("position", Q.asc),
      );
    },

    /** Задачи, запланированные на день, кроме удалённых (экран «Сегодня»). */
    queryPlannedOn(date: LocalDate): Query<Task> {
      return tasks.query(
        notDeleted,
        Q.where("planned_date", requireDate("planned_date", date)),
      );
    },

    async create(input: NewTask): Promise<Task> {
      const title = requireText("title", input.title, 1, TITLE_MAX);
      const note = optionalText("note", input.note, NOTE_MAX);
      const plannedDate = cleanPlan(input.plannedDate);
      const dayPart = cleanDayPart(input.dayPart);
      return db.write(async () => {
        const [last] = await tasks
          .query(notDeleted, Q.sortBy("position", Q.desc), Q.take(1))
          .fetch();
        return tasks.create((r) => {
          r.title = title;
          r.note = note;
          r.status = "open";
          r.plannedDate = plannedDate;
          r.dayPart = dayPart;
          r.doneAt = null;
          r.position = (last?.position ?? -1) + 1;
          r.deletedAt = null;
        });
      });
    },

    async update(id: string, patch: TaskPatch): Promise<void> {
      const title =
        patch.title === undefined
          ? undefined
          : requireText("title", patch.title, 1, TITLE_MAX);
      const note =
        patch.note === undefined
          ? undefined
          : optionalText("note", patch.note, NOTE_MAX);
      const plannedDate =
        patch.plannedDate === undefined
          ? undefined
          : cleanPlan(patch.plannedDate);
      const dayPart =
        patch.dayPart === undefined ? undefined : cleanDayPart(patch.dayPart);
      await db.write(async () => {
        const task = await find(id);
        await task.update((r) => {
          if (title !== undefined) r.title = title;
          if (note !== undefined) r.note = note;
          if (plannedDate !== undefined) r.plannedDate = plannedDate;
          if (dayPart !== undefined) r.dayPart = dayPart;
        });
      });
    },

    complete: (id: string) => setStatus(id, "done"),
    cancel: (id: string) => setStatus(id, "cancelled"),
    reopen: (id: string) => setStatus(id, "open"),

    /** FR-TSK-02: день и часть дня одной записью; null — обратно в инбокс. */
    async plan(id: string, plannedDate: LocalDate | null, dayPart: DayPart | null): Promise<void> {
      const date = cleanPlan(plannedDate);
      const part = date === null ? null : cleanDayPart(dayPart);
      await db.write(async () => {
        const task = await find(id);
        await task.update((r) => {
          r.plannedDate = date;
          r.dayPart = part;
        });
      });
    },

    /** R-DEL-1: мягкое удаление. */
    async remove(id: string): Promise<void> {
      await db.write(async () => {
        const task = await find(id);
        await task.update((r) => {
          r.deletedAt = clock.nowMs();
        });
      });
    },

    /** FR-TSK-04: «Отменить» в тосте после удаления. */
    async restore(id: string): Promise<void> {
      await db.write(async () => {
        const [task] = await tasks.query(Q.where("id", id)).fetch();
        if (!task) throw new RepoError("not_found", `task ${id} не найдена`);
        await task.update((r) => {
          r.deletedAt = null;
        });
      });
    },
  };
}

export type TaskRepo = ReturnType<typeof createTaskRepo>;
