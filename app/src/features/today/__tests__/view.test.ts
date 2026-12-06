// Склейка экрана «Сегодня»: входы движка из строк БД и секции по частям дня.
// Движок подменён функцией: его правила проверяются векторами в core/tests.
import type { PlanHabit, PlanTask, TodayPlan } from "../../../core/engine";
import { buildTodayView, nextCheck, planInputs, type TodaySource } from "../model/view";

const TODAY = "2026-12-05";

const source: TodaySource = {
  habits: [
    {
      id: "h-run",
      action: "Пробежка",
      miniAction: "надеть кроссовки",
      anchor: "кофе",
      dayPart: "morning",
      position: 0,
      startDate: "2026-11-01",
      archived: false,
    },
    {
      id: "h-read",
      action: "Чтение",
      miniAction: "открыть книгу",
      anchor: null,
      dayPart: "evening",
      position: 0,
      startDate: "2026-11-01",
      archived: false,
    },
    {
      id: "h-new",
      action: "Без расписания",
      miniAction: "—",
      anchor: null,
      dayPart: "anytime",
      position: 1,
      startDate: TODAY,
      archived: false,
    },
  ],
  schedules: [
    { habitId: "h-run", fromDate: "2026-11-01", schedule: { kind: "daily" } },
    { habitId: "h-read", fromDate: "2026-11-01", schedule: { kind: "weekly_count", count: 3 } },
  ],
  pauses: [{ habitId: "h-read", fromDate: "2026-11-10", toDate: "2026-11-12" }],
  checks: [
    { habitId: "h-run", date: "2026-12-04", kind: "full" },
    { habitId: "h-read", date: TODAY, kind: "mini" },
  ],
  tasks: [
    { id: "t-1", title: "Купить хлеб", status: "open", plannedDate: TODAY, dayPart: "evening", position: 3 },
    { id: "t-2", title: "Позвонить", status: "done", plannedDate: TODAY, dayPart: null, position: 1 },
  ],
};

const status = (over: Partial<TodayPlan["habits"][number]["status"]> = {}) => ({
  state: "active" as const,
  streak: 3,
  bestStreak: 5,
  dueToday: true,
  todayCheck: null,
  weekProgress: null,
  ...over,
});

test("история каждой привычки собирается из своих строк, привычка без расписания ждёт", () => {
  const { habits, tasks } = planInputs(source);
  expect(habits.map((h) => h.id)).toEqual(["h-run", "h-read"]);
  expect(habits[1]?.history).toEqual({
    startDate: "2026-11-01",
    archived: false,
    schedules: [{ fromDate: "2026-11-01", schedule: { kind: "weekly_count", count: 3 } }],
    pauses: [{ fromDate: "2026-11-10", toDate: "2026-11-12" }],
    checks: [{ date: TODAY, kind: "mini" }],
  });
  expect(tasks[1]).toEqual({ id: "t-2", status: "done", plannedDate: TODAY, dayPart: null, position: 1 });
});

test("секции идут по частям дня, порядок внутри — как вернул движок", () => {
  const plan = jest.fn(
    (_h: readonly PlanHabit[], _t: readonly PlanTask[], _today: string): TodayPlan => ({
      habits: [
        { id: "h-run", dayPart: "morning", status: status({ state: "recovery", streak: 4 }) },
        {
          id: "h-read",
          dayPart: "evening",
          status: status({ todayCheck: "mini", weekProgress: { done: 2, target: 3 } }),
        },
      ],
      tasks: [
        { id: "t-1", dayPart: "evening", done: false },
        { id: "t-2", dayPart: "anytime", done: true },
      ],
    }),
  );
  const view = buildTodayView(source, TODAY, plan);

  expect(plan).toHaveBeenCalledWith(expect.any(Array), expect.any(Array), TODAY);
  expect(view.sections.map((s) => [s.dayPart, s.tasks.map((i) => i.id), s.habits.map((i) => i.id)])).toEqual([
    ["morning", [], ["h-run"]],
    ["afternoon", [], []],
    ["evening", ["t-1"], ["h-read"]],
    ["anytime", ["t-2"], []],
  ]);
  expect(view.sections[0]?.habits[0]).toMatchObject({
    kind: "habit",
    action: "Пробежка",
    state: "recovery",
    streak: 4,
    recoveryHint: true,
  });
  expect(view.sections[2]?.habits[0]).toMatchObject({ check: "mini", recoveryHint: false });
  expect(view).toMatchObject({ total: 4, done: 2 });
});

test("подсказка двухминутки только в восстановлении и без отметки (FR-TOD-02)", () => {
  const plan = (): TodayPlan => ({
    habits: [
      { id: "h-run", dayPart: "morning", status: status({ state: "recovery", todayCheck: "full" }) },
      { id: "h-read", dayPart: "evening", status: status({ state: "broken" }) },
    ],
    tasks: [],
  });
  const habits = buildTodayView(source, TODAY, plan).sections.flatMap((s) => s.habits);
  expect(habits.map((h) => h.recoveryHint)).toEqual([false, false]);
});

test("пустой день — четыре пустых блока, как в v1", () => {
  const view = buildTodayView(source, TODAY, () => ({ habits: [], tasks: [] }));
  expect(view.sections.map((s) => [s.dayPart, s.tasks.length + s.habits.length])).toEqual([
    ["morning", 0],
    ["afternoon", 0],
    ["evening", 0],
    ["anytime", 0],
  ]);
  expect(view).toMatchObject({ total: 0, done: 0 });
});

test.each([
  [null, "tap", "full"],
  ["full", "tap", null],
  ["mini", "tap", null],
  [null, "long_press", "mini"],
  ["full", "long_press", "mini"],
  ["mini", "long_press", "mini"],
] as const)("FR-HAB-05: отметка %s, жест %s → %s", (current, gesture, expected) => {
  expect(nextCheck(current, gesture)).toBe(expected);
});
