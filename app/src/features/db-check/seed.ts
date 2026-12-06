// Пример данных для проверки экрана «Сегодня» на устройстве (dev).
// Даты считаются от сегодняшнего дня движком, а не через Date (FE-4).
import type { Database } from "@nozbe/watermelondb";

import type { LocalDate } from "../../core/domain";
import { HabitEngine } from "../../core/engine";
import { createCheckRepo } from "../../entities/check";
import { getDatabase } from "../../entities/database";
import { createHabitRepo } from "../../entities/habit";
import { createIdentityRepo } from "../../entities/identity";
import { createSettingsRepo } from "../../entities/settings";
import { createTaskRepo } from "../../entities/task";
import { ru } from "../../shared/i18n/ru";

const s = ru.dev.seed;

/** Дни со смещением от today, кроме пропусков. */
function daysBack(today: LocalDate, from: number, to: number, skip: number[] = []): LocalDate[] {
  const out: LocalDate[] = [];
  for (let offset = from; offset <= to; offset += 1) {
    if (!skip.includes(offset)) out.push(HabitEngine.addDays(today, -offset));
  }
  return out;
}

/**
 * Создаёт идентичность, три привычки с историей и задачу на сегодня.
 * Если привычки уже есть, ничего не делает и возвращает false.
 */
export async function seedSampleData(db: Database = getDatabase()): Promise<boolean> {
  const habits = createHabitRepo(db);
  if ((await habits.queryActive().fetchCount()) > 0) return false;
  const settings = await createSettingsRepo(db).ensure(HabitEngine.deviceTimezone());
  const today = HabitEngine.today(settings);
  const checks = createCheckRepo(db);
  const identity = await createIdentityRepo(db).create(s.identity);

  const add = async (
    input: Omit<Parameters<typeof habits.create>[0], "identityId">,
    checked: LocalDate[],
  ) => {
    const habit = await habits.create({ ...input, identityId: identity.id }, today);
    for (const date of checked) await checks.set(habit.id, date, "full");
    return habit;
  };

  // Серия с давним двойным пропуском: active, стрик 9.
  await add(
    {
      action: s.morningAction,
      miniAction: s.morningMini,
      anchor: s.morningAnchor,
      dayPart: "morning",
      schedule: { kind: "daily" },
      startDate: HabitEngine.addDays(today, -20),
    },
    daysBack(today, 1, 20, [10, 11]),
  );
  // Вчера пропуск: recovery с подсказкой двухминутки.
  await add(
    {
      action: s.eveningAction,
      miniAction: s.eveningMini,
      anchor: s.eveningAnchor,
      dayPart: "evening",
      schedule: { kind: "daily" },
      startDate: HabitEngine.addDays(today, -14),
    },
    daysBack(today, 2, 14),
  );
  // N раз в неделю: прогресс недели.
  await add(
    {
      action: s.weeklyAction,
      miniAction: s.weeklyMini,
      anchor: null,
      dayPart: "afternoon",
      schedule: { kind: "weekly_count", count: 3 },
      startDate: HabitEngine.addDays(today, -21),
    },
    daysBack(today, 1, 21, [2, 3, 5, 6, 8, 9, 12, 13, 15, 16, 19, 20]),
  );
  await createTaskRepo(db).create({ title: s.task, plannedDate: today, dayPart: "evening" });
  return true;
}
