// Связка экрана «Сегодня» с БД: реактивные запросы видят отметки, смену вида
// отметки и новые задачи без перезапуска. БД — LokiJS в памяти, движок
// подменён простым правилом «назначено всё, отметка — за сегодня».
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { createTestClock, createTestDatabase } from "../../../entities/database/testDb";
import { createHabitRepo } from "../../../entities/habit";
import { createIdentityRepo } from "../../../entities/identity";
import { createTaskRepo } from "../../../entities/task";
import { useTodayActions } from "../model/useTodayActions";
import { useTodayData } from "../model/useTodayData";

const TODAY = "2026-12-05";

type MockHabit = { id: string; dayPart: number; habit: { checks: { date: string; kind: number }[] } };
type MockTask = { id: string; status: number; plannedDate?: string; dayPart?: number };

jest.mock("../../../entities/database", () => ({ getDatabase: () => null }));
jest.mock("atime-core-native", () => {
  const generated = jest.requireActual("atime-core-native/src/generated/atime_core_ffi");
  return {
    ...generated,
    localDate: jest.fn(() => "2026-12-05"),
    todayPlan: jest.fn((habits: MockHabit[], tasks: MockTask[], today: string) => ({
      habits: habits.map((h) => ({
        id: h.id,
        dayPart: h.dayPart,
        status: {
          state: generated.HabitState.New,
          streak: 0,
          bestStreak: 0,
          dueToday: true,
          todayCheck: h.habit.checks.find((c) => c.date === today)?.kind,
        },
      })),
      tasks: tasks
        .filter((t) => t.plannedDate === today)
        .map((t) => ({
          id: t.id,
          dayPart: t.dayPart ?? generated.DayPart.Anytime,
          done: t.status === generated.TaskStatus.Done,
        })),
    })),
  };
});
jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

async function setup() {
  const clock = createTestClock();
  const db = createTestDatabase(clock);
  const identity = await createIdentityRepo(db, clock).create("Я бегаю");
  const habit = await createHabitRepo(db, clock).create(
    {
      identityId: identity.id,
      action: "Пробежка",
      miniAction: "надеть кроссовки",
      dayPart: "morning",
      schedule: { kind: "daily" },
      startDate: "2026-12-01",
    },
    TODAY,
  );
  const hook = await renderHook(() => {
    const data = useTodayData(db);
    const actions = useTodayActions(data.status === "ready" ? data.today : null, db);
    return { data, actions };
  });
  await waitFor(() => expect(hook.result.current.data.status).toBe("ready"));
  return { db, habit, hook };
}

function firstHabit(data: ReturnType<typeof useTodayData>) {
  if (data.status !== "ready") throw new Error(`not ready: ${data.status}`);
  const item = data.view.sections[0]?.items[0];
  if (item?.kind !== "habit") throw new Error("no habit");
  return item;
}

test("настройки создаются при первом открытии, день считает движок", async () => {
  const { hook } = await setup();
  const data = hook.result.current.data;
  expect(data).toMatchObject({ status: "ready", today: TODAY });
  expect(firstHabit(data)).toMatchObject({ action: "Пробежка", check: null });
});

test("тап, удержание и повторный тап меняют отметку на экране", async () => {
  const { hook } = await setup();
  await act(() => hook.result.current.actions.checkHabit(firstHabit(hook.result.current.data), "tap"));
  await waitFor(() => expect(firstHabit(hook.result.current.data).check).toBe("full"));

  await act(() => hook.result.current.actions.checkHabit(firstHabit(hook.result.current.data), "long_press"));
  await waitFor(() => expect(firstHabit(hook.result.current.data).check).toBe("mini"));

  await act(() => hook.result.current.actions.checkHabit(firstHabit(hook.result.current.data), "tap"));
  await waitFor(() => expect(firstHabit(hook.result.current.data).check).toBeNull());
});

test("быстрая задача уходит в инбокс, задача на сегодня отмечается", async () => {
  const { db, hook } = await setup();
  await act(async () => {
    expect(await hook.result.current.actions.addTask("  Купить молоко ")).toBe(true);
  });
  const [inbox] = await createTaskRepo(db).queryOpen().fetch();
  expect(inbox).toMatchObject({ title: "Купить молоко", plannedDate: null });

  await act(async () => {
    await createTaskRepo(db).create({ title: "Позвонить", plannedDate: TODAY });
  });
  await waitFor(() => {
    const data = hook.result.current.data;
    expect(data.status === "ready" && data.view.total).toBe(2);
  });
  const data = hook.result.current.data;
  const task = data.status === "ready" ? data.view.sections.flatMap((s) => s.items).find((i) => i.kind === "task") : undefined;
  if (task?.kind !== "task") throw new Error("no task");
  await act(() => hook.result.current.actions.toggleTask(task));
  await waitFor(() => {
    const next = hook.result.current.data;
    expect(next.status === "ready" && next.view.done).toBe(1);
  });
});
