import { createCheckRepo } from "../check";
import { acceptSchedule, createTestClock, createTestDatabase } from "../database/testDb";
import { createHabitRepo } from "../habit";
import { createIdentityRepo } from "../identity";
import { createTaskRepo } from "../task";

async function withHabit() {
  const clock = createTestClock();
  const db = createTestDatabase(clock);
  const identity = await createIdentityRepo(db, clock).create("Я читаю");
  const habit = await createHabitRepo(db, clock, acceptSchedule).create(
    {
      identityId: identity.id,
      action: "читать 20 минут",
      miniAction: "открыть книгу",
      dayPart: "evening",
      schedule: { kind: "daily" },
      startDate: "2026-12-01",
    },
    "2026-12-05",
  );
  return { db, clock, habit, checks: createCheckRepo(db, clock) };
}

describe("check repo (R-CHK-1)", () => {
  test("одна отметка на день: повторная меняет вид, а не добавляет строку", async () => {
    const { db, habit, checks } = await withHabit();
    await checks.set(habit.id, "2026-12-05", "mini");
    await checks.set(habit.id, "2026-12-05", "full");
    const live = await checks.queryForHabit(habit.id).fetch();
    expect(live.map((c) => [c.date, c.kind])).toEqual([["2026-12-05", "full"]]);
    expect(await db.get("habit_checks").query().fetchCount()).toBe(1);
  });

  test("clear снимает отметку, повторная отметка оживляет ту же строку", async () => {
    const { db, habit, checks } = await withHabit();
    const first = await checks.set(habit.id, "2026-12-04", "full");
    await checks.clear(habit.id, "2026-12-04");
    expect(await checks.queryForDate("2026-12-04").fetchCount()).toBe(0);
    const again = await checks.set(habit.id, "2026-12-04", "mini");
    expect(again.id).toBe(first.id);
    expect(again.deletedAt).toBeNull();
    expect(await db.get("habit_checks").query().fetchCount()).toBe(1);
  });

  test("нельзя отметить несуществующую привычку или кривую дату", async () => {
    const { habit, checks } = await withHabit();
    await expect(checks.set("нет", "2026-12-05", "full")).rejects.toMatchObject(
      {
        code: "not_found",
      },
    );
    await expect(
      checks.set(habit.id, "2026-13-01", "full"),
    ).rejects.toMatchObject({
      code: "invalid_date",
    });
  });
});

describe("task repo", () => {
  test("create → complete ставит done_at, reopen и cancel его снимают", async () => {
    const clock = createTestClock();
    const repo = createTaskRepo(createTestDatabase(clock), clock);
    const task = await repo.create({
      title: " Купить кофе ",
      note: "",
      plannedDate: "2026-12-06",
    });
    expect(task).toMatchObject({
      title: "Купить кофе",
      note: null,
      status: "open",
      position: 0,
    });
    clock.advance(5000);
    await repo.complete(task.id);
    expect(await repo.find(task.id)).toMatchObject({
      status: "done",
      doneAt: clock.nowMs(),
    });
    await repo.reopen(task.id);
    expect(await repo.find(task.id)).toMatchObject({
      status: "open",
      doneAt: null,
    });
    await repo.cancel(task.id);
    expect(await repo.find(task.id)).toMatchObject({
      status: "cancelled",
      doneAt: null,
    });
    expect(await repo.queryOpen().fetchCount()).toBe(0);
  });

  test("проверки длины и даты, мягкое удаление", async () => {
    const repo = createTaskRepo(createTestDatabase());
    await expect(repo.create({ title: "x".repeat(201) })).rejects.toMatchObject(
      {
        code: "text_length",
      },
    );
    await expect(
      repo.create({ title: "a", note: "n".repeat(2001) }),
    ).rejects.toMatchObject({
      code: "text_length",
    });
    await expect(
      repo.create({ title: "a", plannedDate: "завтра" }),
    ).rejects.toMatchObject({
      code: "invalid_date",
    });
    const task = await repo.create({ title: "a", dayPart: "afternoon" });
    await repo.update(task.id, { plannedDate: "2026-12-07", dayPart: null });
    expect(await repo.find(task.id)).toMatchObject({
      plannedDate: "2026-12-07",
      dayPart: null,
    });
    await repo.remove(task.id);
    await expect(repo.find(task.id)).rejects.toMatchObject({
      code: "not_found",
    });
  });
});

describe("task repo: планирование и отмена удаления", () => {
  test("plan ставит день и часть дня, null возвращает в инбокс без части дня", async () => {
    const repo = createTaskRepo(createTestDatabase());
    const task = await repo.create({ title: "позвонить" });
    await repo.plan(task.id, "2026-12-07", "evening");
    expect(await repo.find(task.id)).toMatchObject({ plannedDate: "2026-12-07", dayPart: "evening" });
    await repo.plan(task.id, null, "morning");
    expect(await repo.find(task.id)).toMatchObject({ plannedDate: null, dayPart: null });
    await expect(repo.plan(task.id, "7 декабря", null)).rejects.toMatchObject({ code: "invalid_date" });
  });

  test("restore возвращает мягко удалённую задачу", async () => {
    const repo = createTaskRepo(createTestDatabase());
    const task = await repo.create({ title: "купить хлеб" });
    await repo.remove(task.id);
    expect(await repo.queryOpen().fetchCount()).toBe(0);
    await repo.restore(task.id);
    expect(await repo.find(task.id)).toMatchObject({ title: "купить хлеб", deletedAt: null });
    expect(await repo.queryOpen().fetchCount()).toBe(1);
    await expect(repo.restore("нет")).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("выборки для экрана «Сегодня»", () => {
  test("queryPlannedOn — только живые задачи на этот день, queryAll — живые отметки", async () => {
    const { db, clock, habit, checks } = await withHabit();
    const tasks = createTaskRepo(db, clock);
    const today = await tasks.create({ title: "сегодня", plannedDate: "2026-12-05" });
    await tasks.create({ title: "завтра", plannedDate: "2026-12-06" });
    await tasks.create({ title: "без даты" });
    const removed = await tasks.create({ title: "удалена", plannedDate: "2026-12-05" });
    await tasks.remove(removed.id);
    expect((await tasks.queryPlannedOn("2026-12-05").fetch()).map((t) => t.id)).toEqual([today.id]);

    await checks.set(habit.id, "2026-12-04", "full");
    await checks.set(habit.id, "2026-12-05", "mini");
    await checks.clear(habit.id, "2026-12-04");
    expect((await checks.queryAll().fetch()).map((c) => c.date)).toEqual(["2026-12-05"]);
  });
});
