// Инбокс и лист задачи на настоящей БД (LokiJS в памяти). Движок подменён:
// сегодня — 2026-12-05, инбокс — правило R-INB-1 (открытые без даты или
// с прошедшей датой, просроченные первыми).
import type { Database } from "@nozbe/watermelondb";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";

import { createTestClock, createTestDatabase } from "../../../entities/database/testDb";
import { createTaskRepo } from "../../../entities/task";
import { ThemeProvider } from "../../../shared/theme";
import { useToastStore } from "../../../shared/ui";
import { buildInboxView, type TaskSnapshot } from "../model/inbox";
import { planDays } from "../model/planDays";
import { useInboxData } from "../model/useInboxData";
import { useTaskActions } from "../model/useTaskActions";
import { useTaskData } from "../model/useTaskData";
import { InboxContent } from "../ui/InboxContent";
import { TaskSheetContent } from "../ui/TaskSheetContent";

type MockTask = { id: string; status: number; plannedDate?: string; position: number };

jest.mock("../../../entities/database", () => ({ getDatabase: () => null }));
jest.mock("atime-core-native", () => {
  const generated = jest.requireActual("atime-core-native/src/generated/atime_core_ffi");
  const shift = (date: string, days: number) =>
    new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  return {
    ...generated,
    localDate: jest.fn(() => "2026-12-05"),
    addDays: jest.fn(shift),
    weekStart: jest.fn((date: string) => {
      const weekday = (new Date(Date.parse(`${date}T00:00:00Z`)).getUTCDay() + 6) % 7;
      return shift(date, -weekday);
    }),
    inbox: jest.fn((tasks: MockTask[], today: string) =>
      tasks
        .filter((t) => t.status === generated.TaskStatus.Open && (t.plannedDate === undefined || t.plannedDate < today))
        .sort((a, b) => {
          if (a.plannedDate !== b.plannedDate) {
            if (a.plannedDate === undefined) return 1;
            if (b.plannedDate === undefined) return -1;
            return a.plannedDate < b.plannedDate ? -1 : 1;
          }
          return a.position - b.position;
        })
        .map((t) => t.id),
    ),
  };
});
jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const toast = () => useToastStore.getState().current;

async function setup() {
  const clock = createTestClock();
  const db = createTestDatabase(clock);
  const repo = createTaskRepo(db, clock);
  const noDate = await repo.create({ title: "Позвонить маме" });
  const overdue = await repo.create({ title: "Оплатить интернет", plannedDate: "2026-12-03", dayPart: "morning" });
  const today = await repo.create({ title: "Купить хлеб", plannedDate: "2026-12-05" });
  const done = await repo.create({ title: "Сделано раньше" });
  await repo.complete(done.id);
  const removed = await repo.create({ title: "Удалена" });
  await repo.remove(removed.id);
  return { db, repo, ids: { noDate: noDate.id, overdue: overdue.id, today: today.id } };
}

beforeEach(() => useToastStore.setState({ current: null }));

describe("модель инбокса", () => {
  const rows: TaskSnapshot[] = [
    { id: "a", title: "А", status: "open", plannedDate: null, dayPart: null, position: 0 },
    { id: "b", title: "Б", status: "open", plannedDate: "2026-12-01", dayPart: null, position: 1 },
  ];

  test("порядок задаёт правило движка, группы — по наличию даты", () => {
    const view = buildInboxView(rows, "2026-12-05", () => ["b", "a", "нет"]);
    expect(view).toEqual({
      overdue: [{ id: "b", title: "Б", plannedDate: "2026-12-01" }],
      noDate: [{ id: "a", title: "А", plannedDate: null }],
      total: 2,
    });
  });

  test("варианты дня: сегодня, завтра и дальше подряд, с днём недели", () => {
    const addDays = (d: string, n: number) =>
      new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
    const calendar = { addDays, weekStart: () => "2026-11-30" };
    const days = planDays("2026-12-05", calendar);
    expect(days.slice(0, 3)).toEqual([
      { date: "2026-12-05", weekday: 6, day: 5, kind: "today" },
      { date: "2026-12-06", weekday: 7, day: 6, kind: "tomorrow" },
      { date: "2026-12-07", weekday: 1, day: 7, kind: "later" },
    ]);
    expect(days).toHaveLength(16);
  });
});

describe("инбокс на БД", () => {
  test("просроченные и без даты; сегодняшние, выполненные и удалённые не попадают", async () => {
    const { db, repo, ids } = await setup();
    const { result } = await renderHook(() => useInboxData(db));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const ready = () => {
      if (result.current.status !== "ready") throw new Error("не готово");
      return result.current.view;
    };
    expect(ready().overdue.map((t) => t.id)).toEqual([ids.overdue]);
    expect(ready().noDate.map((t) => t.id)).toEqual([ids.noDate]);

    await act(async () => {
      await repo.plan(ids.noDate, "2026-12-06", "evening");
    });
    await waitFor(() => expect(ready().total).toBe(1));
  });

  function InboxHarness({ db }: { db: Database }) {
    const data = useInboxData(db);
    const actions = useTaskActions(db);
    if (data.status !== "ready") return null;
    return <InboxContent view={data.view} actions={actions} onOpen={jest.fn()} />;
  }

  test("быстрый ввод, выполнение и «Отменить» в тосте", async () => {
    const { db, ids } = await setup();
    await render(
      <ThemeProvider preference="dark">
        <InboxHarness db={db} />
      </ThemeProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("inbox-count")).toHaveTextContent("2"));
    expect(screen.getByText("Была на 3 декабря")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("Новая задача"), "Записаться к врачу");
    await act(async () => {
      await fireEvent(screen.getByLabelText("Новая задача"), "submitEditing");
    });
    await waitFor(() => expect(screen.getByText("Записаться к врачу")).toBeOnTheScreen());
    expect(toast()?.message).toBe("Задача в инбоксе");

    await fireEvent.press(screen.getByTestId(`inbox-complete-${ids.overdue}`));
    await waitFor(() => expect(screen.queryByText("Оплатить интернет")).toBeNull());
    expect(toast()).toMatchObject({ message: "Задача выполнена", actionLabel: "Отменить" });
    await act(async () => {
      toast()?.onAction?.();
    });
    await waitFor(() => expect(screen.getByText("Оплатить интернет")).toBeOnTheScreen());
  });

  test("пустой инбокс объясняет, что сюда попадает", async () => {
    const db = createTestDatabase(createTestClock());
    await render(
      <ThemeProvider preference="light">
        <InboxHarness db={db} />
      </ThemeProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("inbox-empty")).toBeOnTheScreen());
    expect(screen.queryByTestId("inbox-count")).toBeNull();
  });
});

describe("лист задачи", () => {
  function SheetHarness({ db, id, onDone }: { db: Database; id: string; onDone: () => void }) {
    const data = useTaskData(id, db);
    const actions = useTaskActions(db);
    if (data.status !== "ready") return null;
    return (
      <TaskSheetContent task={data.task} today={data.today} overdue={data.overdue} actions={actions} onDone={onDone} />
    );
  }

  async function openSheet(db: Database, id: string) {
    const onDone = jest.fn();
    await render(
      <ThemeProvider preference="dark">
        <SheetHarness db={db} id={id} onDone={onDone} />
      </ThemeProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("task-status")).toBeOnTheScreen());
    return onDone;
  }

  test("из инбокса в два касания: день, затем часть дня (FR-TSK-02)", async () => {
    const { db, repo, ids } = await setup();
    const onDone = await openSheet(db, ids.noDate);
    expect(screen.getByTestId("task-status")).toHaveTextContent("Сейчас в инбоксе");
    expect(screen.queryByTestId("task-to-inbox")).toBeNull();

    await fireEvent.press(screen.getByTestId("plan-day-tomorrow"));
    expect(onDone).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("plan-part-evening"));
    expect(onDone).toHaveBeenCalledTimes(1);
    await waitFor(async () =>
      expect(await repo.find(ids.noDate)).toMatchObject({ plannedDate: "2026-12-06", dayPart: "evening" }),
    );
    expect(toast()?.message).toBe("Задача на 6 декабря, вечер");
  });

  test("просроченная с частью дня переносится одним касанием", async () => {
    const { db, repo, ids } = await setup();
    const onDone = await openSheet(db, ids.overdue);
    expect(screen.getByTestId("task-status")).toHaveTextContent("Просрочена: была на 3 декабря");
    await fireEvent.press(screen.getByTestId("plan-day-today"));
    expect(onDone).toHaveBeenCalledTimes(1);
    await waitFor(async () =>
      expect(await repo.find(ids.overdue)).toMatchObject({ plannedDate: "2026-12-05", dayPart: "morning" }),
    );
  });

  test("запланированную можно вернуть в инбокс", async () => {
    const { db, repo, ids } = await setup();
    await openSheet(db, ids.today);
    expect(screen.getByTestId("task-status")).toHaveTextContent("Запланирована на 5 декабря, в любое время");
    expect(screen.getByRole("radio", { name: /суббота, 5 декабря/ })).toBeChecked();
    await fireEvent.press(screen.getByTestId("task-to-inbox"));
    await waitFor(async () => expect(await repo.find(ids.today)).toMatchObject({ plannedDate: null, dayPart: null }));
  });

  test("удаление мягкое, «Отменить» возвращает задачу (FR-TSK-04)", async () => {
    const { db, repo, ids } = await setup();
    const onDone = await openSheet(db, ids.noDate);
    await fireEvent.press(screen.getByTestId("task-remove"));
    expect(onDone).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(toast()).toMatchObject({ message: "Задача удалена", durationMs: 5000 }));
    await expect(repo.find(ids.noDate)).rejects.toMatchObject({ code: "not_found" });
    await act(async () => {
      toast()?.onAction?.();
    });
    await waitFor(async () => expect(await repo.find(ids.noDate)).toMatchObject({ title: "Позвонить маме" }));
  });

  test("отмена задачи и возврат в работу", async () => {
    const { db, repo, ids } = await setup();
    await openSheet(db, ids.noDate);
    await fireEvent.press(screen.getByTestId("task-cancel"));
    await waitFor(async () => expect(await repo.find(ids.noDate)).toMatchObject({ status: "cancelled" }));
    await waitFor(() => expect(screen.getByTestId("task-status")).toHaveTextContent("Отменена"));
    expect(screen.queryByTestId("plan-day-today")).toBeNull();
    await fireEvent.press(screen.getByTestId("task-reopen"));
    await waitFor(async () => expect(await repo.find(ids.noDate)).toMatchObject({ status: "open" }));
  });
});
