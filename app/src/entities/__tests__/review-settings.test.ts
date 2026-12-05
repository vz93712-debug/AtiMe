import { createTestDatabase } from "../database/testDb";
import { createReviewRepo } from "../review";
import { createSettingsRepo } from "../settings";

describe("review repo", () => {
  test("одна запись на неделю: повторное сохранение обновляет её", async () => {
    const db = createTestDatabase();
    const repo = createReviewRepo(db);
    await repo.save("2026-11-30", { helped: "утро", hindered: null }, { a: 3 });
    const saved = await repo.save(
      "2026-11-30",
      { helped: "вечер", simplify: "меньше" },
      { a: 5 },
    );
    expect(saved).toMatchObject({
      weekStart: "2026-11-30",
      helped: "вечер",
      hindered: null,
      simplify: "меньше",
      votes: { a: 5 },
    });
    expect(await db.get("weekly_reviews").query().fetchCount()).toBe(1);
    expect(await repo.findByWeek("2026-12-07")).toBeNull();
  });

  test("ответ длиннее 500 символов отклоняется", async () => {
    const repo = createReviewRepo(createTestDatabase());
    await expect(
      repo.save("2026-11-30", { helped: "x".repeat(501) }, {}),
    ).rejects.toMatchObject({
      code: "text_length",
    });
  });
});

describe("settings repo", () => {
  test("ensure создаёт настройки по умолчанию один раз", async () => {
    const db = createTestDatabase();
    const repo = createSettingsRepo(db);
    const first = await repo.ensure("Europe/Moscow");
    const second = await repo.ensure("Asia/Tokyo");
    expect(second.id).toBe(first.id);
    expect(first).toMatchObject({
      timezone: "Europe/Moscow",
      dayStart: "04:00",
      partTimes: { morning: "08:00", afternoon: "13:00", evening: "20:00" },
      theme: "system",
      remindersEnabled: false,
    });
    expect(await db.get("settings").query().fetchCount()).toBe(1);
  });

  test("update проверяет HH:MM и тему", async () => {
    const repo = createSettingsRepo(createTestDatabase());
    await expect(repo.update({ theme: "dark" })).rejects.toMatchObject({
      code: "not_found",
    });
    await repo.ensure("Europe/Moscow");
    await repo.update({
      dayStart: "05:30",
      theme: "dark",
      remindersEnabled: true,
    });
    expect(await repo.current()).toMatchObject({
      dayStart: "05:30",
      theme: "dark",
      remindersEnabled: true,
    });
    await expect(repo.update({ dayStart: "25:00" })).rejects.toMatchObject({
      code: "invalid_value",
    });
    await expect(
      repo.update({
        partTimes: { morning: "8:00", afternoon: "13:00", evening: "20:00" },
      }),
    ).rejects.toMatchObject({ code: "invalid_value" });
  });
});
