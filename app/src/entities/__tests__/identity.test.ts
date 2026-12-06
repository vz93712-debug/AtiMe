import { acceptSchedule, createTestClock, createTestDatabase } from "../database/testDb";
import { createHabitRepo } from "../habit";
import { createIdentityRepo } from "../identity";

const setup = () => {
  const clock = createTestClock();
  const db = createTestDatabase(clock);
  return { db, clock, repo: createIdentityRepo(db, clock) };
};

describe("identity repo", () => {
  test("create: обрезает пробелы, id UUIDv7, позиции по порядку", async () => {
    const { repo } = setup();
    const a = await repo.create("  Я бегаю  ");
    const b = await repo.create("Я читаю");
    expect(a.title).toBe("Я бегаю");
    expect(a.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect([a.position, b.position]).toEqual([0, 1]);
    expect(a.createdAt).toEqual(expect.any(Number));
    expect(a.deletedAt).toBeNull();
    const active = await repo.queryActive().fetch();
    expect(active.map((i) => i.title)).toEqual(["Я бегаю", "Я читаю"]);
  });

  test("длина 1–80 символов Unicode", async () => {
    const { repo } = setup();
    await expect(repo.create("   ")).rejects.toMatchObject({
      code: "text_length",
    });
    await expect(repo.create("я".repeat(81))).rejects.toMatchObject({
      code: "text_length",
    });
    await expect(repo.create("😀".repeat(80))).resolves.toBeDefined();
  });

  test("не больше 5 активных; архив освобождает место", async () => {
    const { repo } = setup();
    const ids: string[] = [];
    for (let i = 0; i < 5; i += 1) ids.push((await repo.create(`И${i}`)).id);
    await expect(repo.create("Шестая")).rejects.toMatchObject({
      code: "too_many_identities",
    });
    await repo.archive(ids[0] ?? "");
    await expect(repo.create("Шестая")).resolves.toBeDefined();
    await expect(repo.unarchive(ids[0] ?? "")).rejects.toMatchObject({
      code: "too_many_identities",
    });
    expect(await repo.queryArchived().fetchCount()).toBe(1);
  });

  test("remove: мягкое удаление вместе с привычками (R-DEL-1)", async () => {
    const { db, clock, repo } = setup();
    const identity = await repo.create("Я бегаю");
    const habits = createHabitRepo(db, clock, acceptSchedule);
    await habits.create(
      {
        identityId: identity.id,
        action: "бегать",
        miniAction: "надеть кроссовки",
        dayPart: "morning",
        schedule: { kind: "daily" },
        startDate: "2026-12-01",
      },
      "2026-12-05",
    );
    clock.advance(1000);
    await repo.remove(identity.id);
    expect(await repo.queryActive().fetchCount()).toBe(0);
    expect(await habits.queryActive().fetchCount()).toBe(0);
    await expect(repo.find(identity.id)).rejects.toMatchObject({
      code: "not_found",
    });
    const raw = await db.get("identities").find(identity.id);
    expect(raw._raw).toMatchObject({ deleted_at: clock.nowMs() });
  });
});
