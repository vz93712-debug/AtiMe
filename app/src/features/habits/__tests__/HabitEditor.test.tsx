// Редактор привычки на настоящей БД (LokiJS в памяти): создание, правка
// с новой записью расписания, пауза, архив с отменой. Движок подменён:
// расписание приводится к канону, сегодня — 2026-12-05.
import type { Database } from "@nozbe/watermelondb";
import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";

import { createTestClock, createTestDatabase } from "../../../entities/database/testDb";
import { createHabitRepo } from "../../../entities/habit";
import { createIdentityRepo } from "../../../entities/identity";
import { ThemeProvider, darkColors } from "../../../shared/theme";
import { useToastStore } from "../../../shared/ui";
import { useHabitEditorActions } from "../model/useHabitEditorActions";
import { useHabitEditorData } from "../model/useHabitEditorData";
import { FirstHabitContent } from "../ui/FirstHabitContent";
import { HabitEditorContent } from "../ui/HabitEditorContent";

const TODAY = "2026-12-05";

jest.mock("../../../entities/database", () => ({ getDatabase: () => null }));
jest.mock("atime-core-native", () => {
  const generated = jest.requireActual("atime-core-native/src/generated/atime_core_ffi");
  return {
    ...generated,
    localDate: jest.fn(() => "2026-12-05"),
    addDays: jest.fn((date: string, days: number) =>
      new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10),
    ),
    validateSchedule: jest.fn((json: string) => {
      const s = JSON.parse(json) as { kind: string; days?: number[]; count?: number };
      if (s.kind === "weekdays") return JSON.stringify({ kind: s.kind, days: [...(s.days ?? [])].sort() });
      return JSON.stringify(s);
    }),
  };
});

function Harness({ db, habitId, onDone }: { db: Database; habitId: string | null; onDone: () => void }) {
  const data = useHabitEditorData({ habitId, dayPart: null }, db);
  const actions = useHabitEditorActions(db);
  if (data.status !== "ready") return null;
  return <HabitEditorContent data={data} habitId={habitId} actions={actions} onDone={onDone} />;
}

async function open(db: Database, habitId: string | null) {
  const onDone = jest.fn();
  await render(
    <ThemeProvider preference="dark">
      <Harness db={db} habitId={habitId} onDone={onDone} />
    </ThemeProvider>,
  );
  await waitFor(() => expect(screen.getByTestId("habit-save")).toBeOnTheScreen());
  return onDone;
}

async function setup(withHabit = false) {
  const clock = createTestClock();
  const db = createTestDatabase(clock);
  const identity = await createIdentityRepo(db, clock).create("Я много читаю");
  if (!withHabit) return { db, identity, habitId: null };
  const habit = await createHabitRepo(db, clock).create(
    {
      identityId: identity.id,
      action: "Читать 20 минут",
      miniAction: "открыть книгу",
      anchor: "ужин",
      dayPart: "evening",
      schedule: { kind: "daily" },
      startDate: "2026-12-01",
    },
    TODAY,
  );
  return { db, identity, habitId: habit.id };
}

const toast = () => useToastStore.getState().current;

test("создание: ошибки пустых полей, затем привычка по дням недели", async () => {
  const { db, identity } = await setup();
  const onDone = await open(db, null);

  // Единственная идентичность выбрана сразу
  expect(screen.getByRole("radio", { name: "Я много читаю" })).toBeChecked();
  await fireEvent.press(screen.getByTestId("habit-save"));
  expect(screen.getByText("Опишите действие")).toBeOnTheScreen();
  expect(screen.getByText("Нужна двухминутная версия")).toBeOnTheScreen();
  expect(screen.getByText("Выберите часть дня")).toBeOnTheScreen();
  expect(onDone).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByTestId("habit-action"), "Читать 20 страниц");
  await fireEvent.changeText(screen.getByTestId("habit-mini"), "одна страница");
  await fireEvent.press(screen.getByRole("radio", { name: "Вечер" }));
  await fireEvent.press(screen.getByRole("radio", { name: "По дням недели" }));
  await fireEvent.press(screen.getByTestId("habit-save"));
  expect(screen.getByText("Выберите хотя бы один день")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("checkbox", { name: "среда" }));
  await fireEvent.press(screen.getByRole("checkbox", { name: "понедельник" }));
  await fireEvent.press(screen.getByTestId("habit-save"));
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));

  const repo = createHabitRepo(db);
  const [habit] = await repo.queryActive().fetch();
  expect(habit).toMatchObject({
    action: "Читать 20 страниц",
    miniAction: "одна страница",
    anchor: null,
    dayPart: "evening",
    identityId: identity.id,
    startDate: TODAY,
  });
  const [schedule] = await repo.schedulesOf(habit?.id ?? "").fetch();
  expect(schedule?.schedule).toEqual({ kind: "weekdays", days: [1, 3] });
  expect(toast()?.message).toBe("Привычка создана");
});

test("новая идентичность создаётся прямо в форме и выбирается", async () => {
  const { db } = await setup();
  await open(db, null);
  await fireEvent.press(screen.getByTestId("identity-add"));
  await fireEvent.changeText(screen.getByTestId("identity-input"), "Я бегаю по утрам");
  await fireEvent.press(screen.getByRole("button", { name: "Добавить" }));
  await waitFor(() => expect(screen.getByRole("radio", { name: "Я бегаю по утрам" })).toBeChecked());
  expect(screen.getByRole("radio", { name: "Я много читаю" })).not.toBeChecked();
});

test("правка: поля из базы, новое расписание действует с сегодня", async () => {
  const { db, habitId } = await setup(true);
  const onDone = await open(db, habitId);
  expect(screen.getByTestId("habit-action")).toHaveDisplayValue("Читать 20 минут");
  expect(screen.getByRole("radio", { name: "Каждый день" })).toBeChecked();

  await fireEvent.changeText(screen.getByTestId("habit-action"), "Читать 30 минут");
  await fireEvent.press(screen.getByRole("radio", { name: "Несколько раз в неделю" }));
  expect(screen.getByTestId("weekly-count")).toHaveTextContent("3 раза в неделю");
  await fireEvent.press(screen.getByRole("button", { name: "Больше" }));
  expect(screen.getByTestId("weekly-count")).toHaveTextContent("4 раза в неделю");
  await fireEvent.press(screen.getByTestId("habit-save"));
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));

  const repo = createHabitRepo(db);
  expect(await repo.find(habitId ?? "")).toMatchObject({ action: "Читать 30 минут", anchor: "ужин" });
  const history = await repo.schedulesOf(habitId ?? "").fetch();
  expect(history.map((s) => [s.fromDate, s.schedule])).toEqual([
    ["2026-12-01", { kind: "daily" }],
    [TODAY, { kind: "weekly_count", count: 4 }],
  ]);
  expect(toast()?.message).toBe("Изменения сохранены");
});

test("пауза ставится и снимается, снятая в тот же день пауза исчезает", async () => {
  const { db, habitId } = await setup(true);
  await open(db, habitId);
  const repo = createHabitRepo(db);

  await fireEvent.press(screen.getByTestId("habit-pause"));
  await waitFor(() => expect(screen.getByTestId("habit-resume")).toBeOnTheScreen());
  const [pause] = await repo.pausesOf(habitId ?? "").fetch();
  expect(pause).toMatchObject({ fromDate: TODAY, toDate: null });

  await fireEvent.press(screen.getByTestId("habit-resume"));
  await waitFor(() => expect(screen.getByTestId("habit-pause")).toBeOnTheScreen());
  expect(await repo.pausesOf(habitId ?? "").fetchCount()).toBe(0);
});

test("архив закрывает редактор, «Отменить» в тосте возвращает привычку", async () => {
  const { db, habitId } = await setup(true);
  const onDone = await open(db, habitId);
  const repo = createHabitRepo(db);

  await fireEvent.press(screen.getByTestId("habit-archive"));
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  expect(await repo.queryActive().fetchCount()).toBe(0);
  expect(toast()).toMatchObject({ message: "Привычка в архиве", actionLabel: "Отменить" });

  toast()?.onAction?.();
  await waitFor(async () => expect(await repo.queryActive().fetchCount()).toBe(1));
});

test("несуществующая привычка — состояние «не найдена»", async () => {
  const { db } = await setup();
  const { result } = await renderHook(() => useHabitEditorData({ habitId: "нет", dayPart: null }, db));
  await waitFor(() => expect(result.current.status).toBe("not_found"));
});

function FirstHarness({ db, onDone }: { db: Database; onDone: () => void }) {
  const data = useHabitEditorData({ habitId: null, dayPart: null }, db);
  const actions = useHabitEditorActions(db);
  if (data.status !== "ready") return null;
  return <FirstHabitContent data={data} actions={actions} step={2} total={3} onDone={onDone} />;
}

test("онбординг: формула собирается вживую, привычка создаётся с идентичностью первого шага", async () => {
  useToastStore.setState({ current: null });
  const { db, identity } = await setup();
  const onDone = jest.fn();
  await render(
    <ThemeProvider preference="dark">
      <FirstHarness db={db} onDone={onDone} />
    </ThemeProvider>,
  );
  await waitFor(() => expect(screen.getByTestId("onboarding-next")).toBeOnTheScreen());
  expect(screen.getByText("Шаг 2 из 3")).toBeOnTheScreen();
  expect(screen.getByTestId("habit-phrase")).toHaveTextContent("После … я …");
  // Идентичность одна и уже выбрана — поле выбора не нужно
  expect(screen.queryByRole("radio", { name: "Я много читаю" })).toBeNull();

  // Якорь необязателен: без него фраза без «После …»
  await fireEvent.changeText(screen.getByTestId("habit-action"), "прочитаю страницу");
  expect(screen.getByTestId("habit-phrase")).toHaveTextContent("Я прочитаю страницу", { exact: true });
  await fireEvent.changeText(screen.getByTestId("habit-anchor"), "утреннего кофе");
  expect(screen.getByTestId("habit-phrase")).toHaveTextContent("После утреннего кофе я прочитаю страницу");

  await fireEvent.press(screen.getByTestId("onboarding-next"));
  expect(screen.getByText("Нужна двухминутная версия")).toBeOnTheScreen();
  expect(screen.getByText("Выберите часть дня")).toBeOnTheScreen();
  // Чипы невыбранной группы обведены цветом ошибки
  expect(screen.getByTestId("day-part-morning")).toHaveStyle({ borderColor: darkColors.danger });
  await fireEvent.changeText(screen.getByTestId("habit-mini"), "открыть книгу");
  await fireEvent.press(screen.getByRole("radio", { name: "Утро" }));
  expect(screen.getByTestId("day-part-morning")).not.toHaveStyle({ borderColor: darkColors.danger });
  expect(screen.getByTestId("day-part-evening")).not.toHaveStyle({ borderColor: darkColors.danger });
  await fireEvent.press(screen.getByTestId("onboarding-next"));
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  // Тоста нет: он закрыл бы кнопки шага 3
  expect(toast()).toBeNull();

  const [habit] = await createHabitRepo(db).queryActive().fetch();
  expect(habit).toMatchObject({
    action: "прочитаю страницу",
    anchor: "утреннего кофе",
    dayPart: "morning",
    identityId: identity.id,
  });
});
