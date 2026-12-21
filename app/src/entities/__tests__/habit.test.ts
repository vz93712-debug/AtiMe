import type { Database } from "@nozbe/watermelondb";

import {
  acceptSchedule,
  createTestClock,
  createTestDatabase,
  type TestClock,
} from "../database/testDb";
import type { Schedule } from "../../core/domain";
import { createHabitRepo, type HabitRepo, type NewHabit } from "../habit";
import { createIdentityRepo } from "../identity";

const TODAY = "2026-12-05";

let db: Database;
let clock: TestClock;
let repo: HabitRepo;
let base: NewHabit;

beforeEach(async () => {
  clock = createTestClock();
  db = createTestDatabase(clock);
  repo = createHabitRepo(db, clock, acceptSchedule);
  const identity = await createIdentityRepo(db, clock).create("Я бегаю");
  base = {
    identityId: identity.id,
    action: "пробежать 3 км",
    miniAction: "надеть кроссовки",
    anchor: "после кофе",
    dayPart: "morning",
    schedule: { kind: "weekdays", days: [1, 3, 5] },
    startDate: "2026-12-01",
  };
});

describe("habit repo: создание и правка", () => {
  test("create пишет привычку и первую запись расписания с from_date = start_date", async () => {
    const habit = await repo.create(base, TODAY);
    expect(habit).toMatchObject({
      action: "пробежать 3 км",
      dayPart: "morning",
      position: 0,
    });
    const history = await repo.schedulesOf(habit.id).fetch();
    expect(history.map((s) => [s.fromDate, s.schedule])).toEqual([
      ["2026-12-01", { kind: "weekdays", days: [1, 3, 5] }],
    ]);
  });

  test("проверки: start_date не позже сегодня, идентичность существует, длины", async () => {
    await expect(
      repo.create({ ...base, startDate: "2026-12-06" }, TODAY),
    ).rejects.toMatchObject({
      code: "start_in_future",
    });
    await expect(
      repo.create({ ...base, identityId: "нет" }, TODAY),
    ).rejects.toMatchObject({
      code: "not_found",
    });
    await expect(
      repo.create({ ...base, miniAction: "" }, TODAY),
    ).rejects.toMatchObject({
      code: "text_length",
    });
    await expect(
      repo.create({ ...base, startDate: "05.12.2026" }, TODAY),
    ).rejects.toMatchObject({
      code: "invalid_date",
    });
    const anchorless = await repo.create({ ...base, anchor: "  " }, TODAY);
    expect(anchorless.anchor).toBeNull();
  });

  test("update: смена части дня ставит привычку в конец новой части", async () => {
    await repo.create({ ...base, dayPart: "evening" }, TODAY);
    const habit = await repo.create(base, TODAY);
    await repo.update(habit.id, { dayPart: "evening", action: "бег" });
    const updated = await repo.find(habit.id);
    expect(updated).toMatchObject({
      dayPart: "evening",
      position: 1,
      action: "бег",
    });
  });
});

describe("habit repo: история расписаний (R-SCH-3)", () => {
  test("смена в другой день добавляет запись, в тот же день — правит её", async () => {
    const habit = await repo.create(base, TODAY);
    await repo.changeSchedule(habit.id, { kind: "daily" }, "2026-12-07");
    await repo.changeSchedule(
      habit.id,
      { kind: "weekly_count", count: 3 },
      "2026-12-07",
    );
    const history = await repo.schedulesOf(habit.id).fetch();
    expect(history.map((s) => [s.fromDate, s.schedule])).toEqual([
      ["2026-12-01", { kind: "weekdays", days: [1, 3, 5] }],
      ["2026-12-07", { kind: "weekly_count", count: 3 }],
    ]);
  });

  test("то же расписание не пишется, возврат к прежнему в тот же день убирает запись", async () => {
    const habit = await repo.create(base, TODAY);
    await repo.changeSchedule(habit.id, { kind: "weekdays", days: [1, 3, 5] }, "2026-12-07");
    expect(await repo.schedulesOf(habit.id).fetchCount()).toBe(1);
    await repo.changeSchedule(habit.id, { kind: "daily" }, "2026-12-07");
    await repo.changeSchedule(habit.id, { kind: "weekdays", days: [1, 3, 5] }, "2026-12-07");
    const history = await repo.schedulesOf(habit.id).fetch();
    expect(history.map((s) => s.fromDate)).toEqual(["2026-12-01"]);
  });

  test("пишется каноническая форма от движка, отказ движка — invalid_schedule", async () => {
    const canonical: Schedule = { kind: "weekdays", days: [1, 3] };
    const engine = jest.fn((s: Schedule): Schedule => {
      if (s.kind === "weekly_count") throw new Error("count must be 1..=6");
      return canonical;
    });
    const strict = createHabitRepo(db, clock, engine);
    const habit = await strict.create({ ...base, schedule: { kind: "weekdays", days: [3, 1] } }, TODAY);
    const [first] = await strict.schedulesOf(habit.id).fetch();
    expect(first?.schedule).toEqual(canonical);
    await expect(
      strict.changeSchedule(habit.id, { kind: "weekly_count", count: 9 }, "2026-12-07"),
    ).rejects.toMatchObject({ code: "invalid_schedule" });
    await expect(
      strict.create({ ...base, schedule: { kind: "weekly_count", count: 0 } }, TODAY),
    ).rejects.toMatchObject({ code: "invalid_schedule" });
    expect(await strict.schedulesOf(habit.id).fetchCount()).toBe(1);
    expect(await strict.queryActive().fetchCount()).toBe(1);
  });

  test("edit меняет поля и расписание вместе; ошибка поля не пишет ничего", async () => {
    const habit = await repo.create(base, TODAY);
    await repo.edit(habit.id, { action: "бег 5 км", anchor: "" }, { kind: "daily" }, "2026-12-07");
    expect(await repo.find(habit.id)).toMatchObject({ action: "бег 5 км", anchor: null });
    const history = await repo.schedulesOf(habit.id).fetch();
    expect(history.map((s) => [s.fromDate, s.schedule.kind])).toEqual([
      ["2026-12-01", "weekdays"],
      ["2026-12-07", "daily"],
    ]);
    await expect(
      repo.edit(habit.id, { identityId: "нет" }, { kind: "weekly_count", count: 2 }, "2026-12-08"),
    ).rejects.toMatchObject({ code: "not_found" });
    expect(await repo.schedulesOf(habit.id).fetchCount()).toBe(2);
  });
});

describe("habit repo: паузы", () => {
  test("пауза, повторная пауза запрещена, возобновление закрывает интервал", async () => {
    const habit = await repo.create(base, TODAY);
    await repo.pause(habit.id, "2026-12-05");
    await expect(repo.pause(habit.id, "2026-12-06")).rejects.toMatchObject({
      code: "pause_open",
    });
    await repo.resume(habit.id, "2026-12-09");
    const [pause] = await repo.pausesOf(habit.id).fetch();
    expect(pause).toMatchObject({
      fromDate: "2026-12-05",
      toDate: "2026-12-09",
    });
  });

  test("новая пауза не может пересечь прошлую", async () => {
    const habit = await repo.create(base, TODAY);
    await repo.pause(habit.id, "2026-12-05");
    await repo.resume(habit.id, "2026-12-09");
    await expect(repo.pause(habit.id, "2026-12-09")).rejects.toMatchObject({
      code: "pause_overlap",
    });
    await expect(repo.pause(habit.id, "2026-12-10")).resolves.toBeDefined();
  });

  test("возобновление в день начала паузы удаляет пустую паузу", async () => {
    const habit = await repo.create(base, TODAY);
    await repo.pause(habit.id, "2026-12-05");
    await repo.resume(habit.id, "2026-12-04");
    expect(await repo.pausesOf(habit.id).fetchCount()).toBe(0);
    await expect(repo.resume(habit.id, "2026-12-05")).rejects.toMatchObject({
      code: "pause_not_open",
    });
  });
});

describe("habit repo: архив и удаление", () => {
  test("архив скрывает из активных, remove удаляет вместе с историей", async () => {
    const habit = await repo.create(base, TODAY);
    await repo.archive(habit.id);
    expect(await repo.queryActive().fetchCount()).toBe(0);
    expect((await repo.queryArchived().fetch()).map((h) => h.id)).toEqual([habit.id]);
    await repo.unarchive(habit.id);
    expect(await repo.queryActive().fetchCount()).toBe(1);
    expect(await repo.queryArchived().fetchCount()).toBe(0);
    await repo.pause(habit.id, TODAY);
    await repo.remove(habit.id);
    expect(await repo.queryActive().fetchCount()).toBe(0);
    expect(await repo.schedulesOf(habit.id).fetchCount()).toBe(0);
    expect(await repo.pausesOf(habit.id).fetchCount()).toBe(0);
  });
});
