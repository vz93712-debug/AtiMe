// Запись привычек и истории расписаний (FE-5): одна операция — одна транзакция.
import { Q, type Database, type Model, type Query } from "@nozbe/watermelondb";

import { systemClock, type Clock } from "../../core/clock";
import {
  DAY_PARTS,
  type DayPart,
  type LocalDate,
  type Schedule,
} from "../../core/domain";
import type { HabitCheck } from "../check/model";
import {
  RepoError,
  isBefore,
  optionalText,
  requireDate,
  requireOneOf,
  requireText,
} from "../common";
import type { Identity } from "../identity/model";
import { Habit, HabitPause, HabitSchedule } from "./model";
import { createPauseOps } from "./pauses";
import {
  createScheduleOps,
  engineScheduleValidator,
  type ScheduleValidator,
} from "./schedules";

const TEXT_MAX = 80;

export type NewHabit = {
  identityId: string;
  action: string;
  miniAction: string;
  anchor?: string | null;
  dayPart: DayPart;
  schedule: Schedule;
  startDate: LocalDate;
};

export type HabitPatch = Partial<
  Pick<NewHabit, "identityId" | "action" | "miniAction" | "anchor" | "dayPart">
>;

type CleanPatch = HabitPatch;

function cleanPatch(patch: HabitPatch): CleanPatch {
  return {
    identityId: patch.identityId,
    action:
      patch.action === undefined
        ? undefined
        : requireText("action", patch.action, 1, TEXT_MAX),
    miniAction:
      patch.miniAction === undefined
        ? undefined
        : requireText("mini_action", patch.miniAction, 1, TEXT_MAX),
    anchor:
      patch.anchor === undefined
        ? undefined
        : optionalText("anchor", patch.anchor, TEXT_MAX),
    dayPart:
      patch.dayPart === undefined
        ? undefined
        : requireOneOf("day_part", patch.dayPart, DAY_PARTS),
  };
}

export function createHabitRepo(
  db: Database,
  clock: Clock = systemClock,
  validateSchedule: ScheduleValidator = engineScheduleValidator,
) {
  const habits = db.get<Habit>(Habit.table);
  const notDeleted = Q.where("deleted_at", null);

  async function find(id: string): Promise<Habit> {
    const [found] = await habits.query(Q.where("id", id), notDeleted).fetch();
    if (!found) throw new RepoError("not_found", `habit ${id} не найдена`);
    return found;
  }

  async function ensureIdentity(identityId: string): Promise<void> {
    const count = await db
      .get<Identity>("identities")
      .query(Q.where("id", identityId), notDeleted)
      .fetchCount();
    if (count === 0) {
      throw new RepoError("not_found", `identity ${identityId} не найдена`);
    }
  }

  async function nextPosition(dayPart: DayPart): Promise<number> {
    const [last] = await habits
      .query(
        notDeleted,
        Q.where("day_part", dayPart),
        Q.sortBy("position", Q.desc),
        Q.take(1),
      )
      .fetch();
    return (last?.position ?? -1) + 1;
  }

  /** Вызывается внутри db.write: правит поля уже проверенным патчем. */
  async function applyPatch(id: string, patch: CleanPatch): Promise<void> {
    const habit = await find(id);
    if (patch.identityId !== undefined) await ensureIdentity(patch.identityId);
    const { dayPart } = patch;
    const position =
      dayPart !== undefined && dayPart !== habit.dayPart
        ? await nextPosition(dayPart)
        : undefined;
    await habit.update((r) => {
      if (patch.identityId !== undefined) r.identityId = patch.identityId;
      if (patch.action !== undefined) r.action = patch.action;
      if (patch.miniAction !== undefined) r.miniAction = patch.miniAction;
      if (patch.anchor !== undefined) r.anchor = patch.anchor;
      if (dayPart !== undefined) r.dayPart = dayPart;
      if (position !== undefined) r.position = position;
    });
  }

  const pauses = createPauseOps(db, clock, find);
  const schedules = createScheduleOps(db, validateSchedule);

  return {
    find,

    /** Активные привычки по частям дня и порядку (реактивный запрос, FE-8). */
    queryActive(): Query<Habit> {
      return habits.query(
        notDeleted,
        Q.where("archived_at", null),
        Q.sortBy("day_part", Q.asc),
        Q.sortBy("position", Q.asc),
      );
    },

    /** Архив: живые привычки с archived_at (вкладка «Привычки»). */
    queryArchived(): Query<Habit> {
      return habits.query(notDeleted, Q.where("archived_at", Q.notEq(null)), Q.sortBy("archived_at", Q.desc));
    },

    /** Была ли хоть одна привычка, включая удалённые: онбординг уже пройден. */
    async everCreated(): Promise<boolean> {
      return (await habits.query().fetchCount()) > 0;
    },

    /** Одна живая привычка как реактивный запрос: пустой, если её удалили. */
    queryById(id: string): Query<Habit> {
      return habits.query(Q.where("id", id), notDeleted);
    },

    queryByIdentity(identityId: string): Query<Habit> {
      return habits.query(
        notDeleted,
        Q.where("identity_id", identityId),
        Q.sortBy("position", Q.asc),
      );
    },

    /** История расписаний по возрастанию from_date (вход движка, R-SCH-3). */
    schedulesOf: schedules.schedulesOf,
    pausesOf: pauses.pausesOf,
    pause: pauses.pause,
    resume: pauses.resume,

    /** Создаёт привычку и первую запись расписания с from_date = start_date. */
    async create(input: NewHabit, today: LocalDate): Promise<Habit> {
      const action = requireText("action", input.action, 1, TEXT_MAX);
      const miniAction = requireText(
        "mini_action",
        input.miniAction,
        1,
        TEXT_MAX,
      );
      const anchor = optionalText("anchor", input.anchor, TEXT_MAX);
      const dayPart = requireOneOf("day_part", input.dayPart, DAY_PARTS);
      const startDate = requireDate("start_date", input.startDate);
      if (isBefore(requireDate("today", today), startDate)) {
        throw new RepoError(
          "start_in_future",
          `start_date ${startDate} позже сегодня ${today}`,
        );
      }
      const schedule = schedules.canonical(input.schedule);
      return db.write(async () => {
        await ensureIdentity(input.identityId);
        const position = await nextPosition(dayPart);
        const habit = habits.prepareCreate((r) => {
          r.identityId = input.identityId;
          r.action = action;
          r.miniAction = miniAction;
          r.anchor = anchor;
          r.dayPart = dayPart;
          r.startDate = startDate;
          r.position = position;
          r.archivedAt = null;
          r.deletedAt = null;
        });
        await db.batch(habit, schedules.prepareFirst(habit.id, schedule, startDate));
        return habit;
      });
    },

    async update(id: string, patch: HabitPatch): Promise<void> {
      const clean = cleanPatch(patch);
      await db.write(() => applyPatch(id, clean));
    },

    /**
     * R-SCH-3: новое расписание действует с сегодняшнего дня. Повторная смена
     * в тот же день правит сегодняшнюю запись, а не плодит новые.
     */
    async changeSchedule(
      id: string,
      schedule: Schedule,
      today: LocalDate,
    ): Promise<void> {
      const from = requireDate("today", today);
      const canonical = schedules.canonical(schedule);
      await db.write(async () => {
        await find(id);
        await schedules.apply(id, canonical, from, clock.nowMs());
      });
    },

    /** Сохранение редактора: поля и расписание одной транзакцией (FE-5). */
    async edit(
      id: string,
      patch: HabitPatch,
      schedule: Schedule,
      today: LocalDate,
    ): Promise<void> {
      const clean = cleanPatch(patch);
      const from = requireDate("today", today);
      const canonical = schedules.canonical(schedule);
      await db.write(async () => {
        await applyPatch(id, clean);
        await schedules.apply(id, canonical, from, clock.nowMs());
      });
    },

    async archive(id: string): Promise<void> {
      await db.write(async () => {
        const habit = await find(id);
        await habit.update((r) => {
          r.archivedAt = clock.nowMs();
        });
      });
    },

    async unarchive(id: string): Promise<void> {
      await db.write(async () => {
        const habit = await find(id);
        await habit.update((r) => {
          r.archivedAt = null;
        });
      });
    },

    /** R-DEL-1: мягкое удаление привычки вместе с расписаниями, паузами и отметками. */
    async remove(id: string): Promise<void> {
      await db.write(async () => {
        const habit = await find(id);
        const now = clock.nowMs();
        const children: Model[] = [];
        for (const table of [
          "habit_schedules",
          "habit_pauses",
          "habit_checks",
        ]) {
          const rows = await db
            .get<HabitSchedule | HabitPause | HabitCheck>(table)
            .query(Q.where("habit_id", id), notDeleted)
            .fetch();
          children.push(...rows);
        }
        await db.batch(
          habit.prepareUpdate((r) => {
            r.deletedAt = now;
          }),
          ...children.map((c) =>
            (c as HabitSchedule).prepareUpdate((r) => {
              r.deletedAt = now;
            }),
          ),
        );
      });
    },
  };
}

export type HabitRepo = ReturnType<typeof createHabitRepo>;
