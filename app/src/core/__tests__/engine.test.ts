// Фасад HabitEngine поверх нативного модуля. Сам движок проверяется
// векторами в core/tests; здесь — только перевод типов и ошибок.
// Enum и фабрики берутся из настоящих привязок, функции движка подменены.
import { EngineError, HabitEngine, type HabitHistory, type PlanTask } from "../engine";

jest.mock("atime-core-native", () => {
  const generated = jest.requireActual("atime-core-native/src/generated/atime_core_ffi");
  class Engine extends Error {
    inner: { code: string; message: string };
    constructor(inner: { code: string; message: string }) {
      super(inner.message);
      this.inner = inner;
    }
  }
  return {
    ...generated,
    engineApiVersion: jest.fn(() => 2),
    localDate: jest.fn((moment: bigint, timezone: string) => {
      if (timezone === "Nowhere/Land") {
        throw new Engine({ code: "invalid_timezone", message: "unknown IANA timezone" });
      }
      return `moment=${moment.toString()}`;
    }),
    validateSchedule: jest.fn((json: string) => {
      if (json.includes("[]")) {
        throw new Engine({ code: "invalid_schedule", message: "days must not be empty" });
      }
      return '{"days":[1,5],"kind":"weekdays"}';
    }),
    habitStatus: jest.fn(),
    todayPlan: jest.fn(),
    inbox: jest.fn(() => ["t1"]),
    weekVotes: jest.fn(),
    resolveChecks: jest.fn(() => ["c2"]),
    reviewWeek: jest.fn(),
    EngineFfiError: {
      instanceOf: (err: unknown) => err instanceof Engine,
      Engine: { getInner: (err: Engine) => err.inner },
    },
  };
});

const native = jest.requireMock("atime-core-native");
const { CheckKind, DayPart, HabitState, TaskStatus } = native;
const settings = { timezone: "Europe/Moscow", dayStart: "04:00" };

const history: HabitHistory = {
  startDate: "2026-11-02",
  archived: false,
  schedules: [{ fromDate: "2026-11-02", schedule: { kind: "weekly_count", count: 3 } }],
  pauses: [{ fromDate: "2026-11-10", toDate: null }],
  checks: [{ date: "2026-12-04", kind: "mini" }],
};

const ffiStatus = {
  state: HabitState.Recovery,
  streak: 4,
  bestStreak: 9,
  dueToday: true,
  todayCheck: undefined,
  weekProgress: { done: 1, target: 3 },
};

test("момент передаётся в движок как int64 (BigInt)", () => {
  expect(HabitEngine.localDate(1_795_818_600_000, settings)).toBe("moment=1795818600000");
  expect(native.localDate).toHaveBeenCalledWith(1_795_818_600_000n, "Europe/Moscow", "04:00");
});

test("ошибка движка превращается в EngineError с кодом", () => {
  const call = () => HabitEngine.localDate(0, { timezone: "Nowhere/Land", dayStart: "04:00" });
  expect(call).toThrow(EngineError);
  try {
    call();
  } catch (err) {
    expect((err as EngineError).code).toBe("invalid_timezone");
  }
});

test("несовпадение версии движка обнаруживается при старте", () => {
  native.engineApiVersion.mockReturnValueOnce(1);
  expect(() => HabitEngine.assertCompatible()).toThrow(/expected 2/);
  expect(() => HabitEngine.assertCompatible()).not.toThrow();
});

test("расписание уходит в движок JSON-строкой и возвращается каноничным", () => {
  expect(HabitEngine.validateSchedule({ kind: "weekdays", days: [5, 1] })).toEqual({
    kind: "weekdays",
    days: [1, 5],
  });
  expect(native.validateSchedule).toHaveBeenCalledWith('{"kind":"weekdays","days":[5,1]}');
  expect(() => HabitEngine.validateSchedule({ kind: "weekdays", days: [] })).toThrow(
    expect.objectContaining({ code: "invalid_schedule" }),
  );
});

test("история привычки переводится в типы движка, статус — обратно", () => {
  native.habitStatus.mockReturnValueOnce(ffiStatus);
  const status = HabitEngine.habitStatus(history, "2026-12-05");

  expect(native.habitStatus).toHaveBeenCalledWith(
    {
      startDate: "2026-11-02",
      archived: false,
      schedules: [{ fromDate: "2026-11-02", schedule: '{"kind":"weekly_count","count":3}' }],
      pauses: [{ fromDate: "2026-11-10", toDate: undefined }],
      checks: [{ date: "2026-12-04", kind: CheckKind.Mini }],
    },
    "2026-12-05",
  );
  expect(status).toEqual({
    state: "recovery",
    streak: 4,
    bestStreak: 9,
    dueToday: true,
    todayCheck: null,
    weekProgress: { done: 1, target: 3 },
  });
});

test("план на сегодня: null уходит как пустое поле, части дня — строками", () => {
  const tasks: PlanTask[] = [
    { id: "t1", status: "open", plannedDate: null, dayPart: null, position: 2 },
    { id: "t2", status: "done", plannedDate: "2026-12-05", dayPart: "evening", position: 1 },
  ];
  native.todayPlan.mockReturnValueOnce({
    habits: [
      {
        id: "h1",
        dayPart: DayPart.Morning,
        status: { ...ffiStatus, todayCheck: CheckKind.Full, weekProgress: undefined },
      },
    ],
    tasks: [{ id: "t2", dayPart: DayPart.Evening, done: true }],
  });

  const plan = HabitEngine.todayPlan(
    [{ id: "h1", dayPart: "morning", position: 0, history }],
    tasks,
    "2026-12-05",
  );

  const [habitsArg, tasksArg] = native.todayPlan.mock.calls[0];
  expect(habitsArg[0]).toMatchObject({ id: "h1", dayPart: DayPart.Morning, position: 0 });
  expect(tasksArg).toEqual([
    { id: "t1", status: TaskStatus.Open, plannedDate: undefined, dayPart: undefined, position: 2 },
    { id: "t2", status: TaskStatus.Done, plannedDate: "2026-12-05", dayPart: DayPart.Evening, position: 1 },
  ]);
  expect(plan.habits[0]).toMatchObject({
    id: "h1",
    dayPart: "morning",
    status: { todayCheck: "full", weekProgress: null },
  });
  expect(plan.tasks).toEqual([{ id: "t2", dayPart: "evening", done: true }]);
});

test("отметки для разбора дублей уходят с created_at в int64", () => {
  const ids = HabitEngine.resolveChecks([
    { id: "c1", habitId: "h1", date: "2026-12-05", kind: "full", createdAt: 1_795_818_600_000 },
  ]);
  expect(ids).toEqual(["c2"]);
  expect(native.resolveChecks.mock.calls[0][0][0]).toMatchObject({
    kind: CheckKind.Full,
    createdAt: 1_795_818_600_000n,
  });
});

test("голоса приходят словарём identity_id → число", () => {
  native.weekVotes.mockReturnValueOnce([
    { identityId: "i1", votes: 5 },
    { identityId: "i2", votes: 0 },
  ]);
  expect(HabitEngine.weekVotes([{ identityId: "i1", checkDates: ["2026-11-30"] }], "2026-11-30")).toEqual({
    i1: 5,
    i2: 0,
  });
});

test("отсутствие недели для обзора — null", () => {
  native.reviewWeek.mockReturnValueOnce(undefined).mockReturnValueOnce("2026-11-30");
  expect(HabitEngine.reviewWeek("2026-12-03")).toBeNull();
  expect(HabitEngine.reviewWeek("2026-12-06")).toBe("2026-11-30");
});

test("незнакомое значение enum из движка — ошибка, а не undefined", () => {
  native.habitStatus.mockReturnValueOnce({ ...ffiStatus, state: 42 });
  expect(() => HabitEngine.habitStatus(history, "2026-12-05")).toThrow(/unknown enum value 42/);
});
