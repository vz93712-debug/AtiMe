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

export function createHabitRepo(db: Database, clock: Clock = systemClock) {
  const habits = db.get<Habit>(Habit.table);
  const schedules = db.get<HabitSchedule>(HabitSchedule.table);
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

  function schedulesOf(habitId: string): Query<HabitSchedule> {
    return schedules.query(
      Q.where("habit_id", habitId),
      notDeleted,
      Q.sortBy("from_date", Q.asc),
    );
  }

  const pauses = createPauseOps(db, clock, find);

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

    queryByIdentity(identityId: string): Query<Habit> {
      return habits.query(
        notDeleted,
        Q.where("identity_id", identityId),
        Q.sortBy("position", Q.asc),
      );
    },

    /** История расписаний по возрастанию from_date (вход движка, R-SCH-3). */
    schedulesOf,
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
        const first = schedules.prepareCreate((r) => {
          r.habitId = habit.id;
          r.schedule = input.schedule;
          r.fromDate = startDate;
          r.deletedAt = null;
        });
        await db.batch(habit, first);
        return habit;
      });
    },

    async update(id: string, patch: HabitPatch): Promise<void> {
      const action =
        patch.action === undefined
          ? undefined
          : requireText("action", patch.action, 1, TEXT_MAX);
      const miniAction =
        patch.miniAction === undefined
          ? undefined
          : requireText("mini_action", patch.miniAction, 1, TEXT_MAX);
      const anchor =
        patch.anchor === undefined
          ? undefined
          : optionalText("anchor", patch.anchor, TEXT_MAX);
      const dayPart =
        patch.dayPart === undefined
          ? undefined
          : requireOneOf("day_part", patch.dayPart, DAY_PARTS);
      await db.write(async () => {
        const habit = await find(id);
        if (patch.identityId !== undefined)
          await ensureIdentity(patch.identityId);
        const position =
          dayPart !== undefined && dayPart !== habit.dayPart
            ? await nextPosition(dayPart)
            : undefined;
        await habit.update((r) => {
          if (patch.identityId !== undefined) r.identityId = patch.identityId;
          if (action !== undefined) r.action = action;
          if (miniAction !== undefined) r.miniAction = miniAction;
          if (anchor !== undefined) r.anchor = anchor;
          if (dayPart !== undefined) r.dayPart = dayPart;
          if (position !== undefined) r.position = position;
        });
      });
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
      await db.write(async () => {
        await find(id);
        const [sameDay] = await schedules
          .query(
            Q.where("habit_id", id),
            Q.where("from_date", from),
            notDeleted,
          )
          .fetch();
        if (sameDay) {
          await sameDay.update((r) => {
            r.schedule = schedule;
          });
          return;
        }
        await schedules.create((r) => {
          r.habitId = id;
          r.schedule = schedule;
          r.fromDate = from;
          r.deletedAt = null;
        });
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
