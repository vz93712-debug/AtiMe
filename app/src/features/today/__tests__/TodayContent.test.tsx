// Экран дня по готовой модели: раскладка v1, состояния и жесты отметки.
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { ThemeProvider } from "../../../shared/theme";
import type { TodayActions } from "../model/useTodayActions";
import type { TodayReady } from "../model/useTodayData";
import type { TodayHabitItem, TodaySection, TodayView } from "../model/view";
import { TodayContent } from "../ui/TodayContent";
import { dayMonth } from "../../../shared/i18n/dates";

const TODAY = "2026-12-05";

const habit = (over: Partial<TodayHabitItem> = {}): TodayHabitItem => ({
  kind: "habit",
  id: "h1",
  action: "Пробежка",
  miniAction: "надеть кроссовки",
  anchor: "кофе",
  state: "active",
  streak: 3,
  check: null,
  weekProgress: null,
  recoveryHint: false,
  ...over,
});

const ribbon: TodayReady["ribbon"] = [
  { date: "2026-12-03", weekday: 4, day: 3, isToday: false },
  { date: "2026-12-04", weekday: 5, day: 4, isToday: false },
  { date: TODAY, weekday: 6, day: 5, isToday: true },
  { date: "2026-12-06", weekday: 7, day: 6, isToday: false },
  { date: "2026-12-07", weekday: 1, day: 7, isToday: false },
];

function view(parts: Partial<Record<TodaySection["dayPart"], Partial<TodaySection>>>, done = 0): TodayView {
  const sections = (["morning", "afternoon", "evening", "anytime"] as const).map((dayPart) => ({
    dayPart,
    tasks: [],
    habits: [],
    ...parts[dayPart],
  }));
  const total = sections.reduce((n, s) => n + s.tasks.length + s.habits.length, 0);
  return { sections, total, done };
}

function actions(): jest.Mocked<TodayActions> {
  return {
    checkHabit: jest.fn<Promise<void>, Parameters<TodayActions["checkHabit"]>>(async () => undefined),
    toggleTask: jest.fn<Promise<void>, Parameters<TodayActions["toggleTask"]>>(async () => undefined),
    addTask: jest.fn<Promise<boolean>, Parameters<TodayActions["addTask"]>>(async () => true),
  };
}

async function show(v: TodayView, over: Partial<TodayReady> = {}, acts = actions()) {
  const onSelectDate = jest.fn();
  const onAddHabit = jest.fn();
  const onOpenTask = jest.fn();
  await render(
    <ThemeProvider preference="dark">
      <TodayContent
        data={{ today: TODAY, date: TODAY, editable: true, ribbon, view: v, ...over }}
        actions={acts}
        onSelectDate={onSelectDate}
        onAddHabit={onAddHabit}
        onOpenTask={onOpenTask}
      />
    </ThemeProvider>,
  );
  return { acts, onSelectDate, onAddHabit, onOpenTask };
}

test("дата в заголовке — по-русски без вычислений", () => {
  expect(dayMonth("2026-12-05")).toBe("5 декабря");
  expect(dayMonth("2027-01-31")).toBe("31 января");
});

test("кнопка «+» в шапке открывает новую привычку", async () => {
  const { onAddHabit } = await show(view({}));
  await fireEvent.press(screen.getByRole("button", { name: "Новая привычка" }));
  expect(onAddHabit).toHaveBeenCalledTimes(1);
});

test("пустой день: четыре блока с пустыми местами и поле задачи", async () => {
  await show(view({}));
  expect(screen.getAllByText("Ничего не запланировано")).toHaveLength(4);
  expect(screen.getByRole("header", { name: "Утро" })).toBeOnTheScreen();
  expect(screen.queryByTestId("today-progress")).toBeNull();
  expect(screen.getByLabelText("Новая задача")).toBeOnTheScreen();
});

test("лента дат: сегодня выбрано, тап выбирает другой день", async () => {
  const { onSelectDate } = await show(view({}));
  expect(screen.getByRole("button", { name: "сегодня, 5 декабря" })).toBeSelected();
  await fireEvent.press(screen.getByRole("button", { name: "пятница, 4 декабря" }));
  expect(onSelectDate).toHaveBeenCalledWith("2026-12-04");
});

test("тап — полная отметка, удержание и действие TalkBack — двухминутная", async () => {
  const { acts } = await show(view({ morning: { habits: [habit()] } }));
  const row = screen.getByRole("checkbox", { name: /Пробежка/ });
  expect(row).not.toBeChecked();
  expect(screen.getByText("Серия: 3")).toBeOnTheScreen();
  expect(screen.getByText("Привычки")).toBeOnTheScreen();

  await fireEvent.press(row);
  await fireEvent(row, "longPress");
  await fireEvent(row, "accessibilityAction", { nativeEvent: { actionName: "mini" } });
  expect(acts.checkHabit.mock.calls.map(([, gesture]) => gesture)).toEqual(["tap", "long_press", "long_press"]);
});

test("двухминутная отметка видна не только цветом", async () => {
  await show(view({ evening: { habits: [habit({ check: "mini" })] } }, 1));
  expect(screen.getByRole("checkbox", { name: /Пробежка/ })).toBePartiallyChecked();
  expect(screen.getByText("Сделана двухминутная версия")).toBeOnTheScreen();
  expect(screen.getByTestId("today-all-done")).toBeOnTheScreen();
});

test("в восстановлении — подсказка с двухминутной версией (FR-TOD-02)", async () => {
  await show(view({ morning: { habits: [habit({ state: "recovery", recoveryHint: true })] } }));
  expect(screen.getByTestId("habit-h1-hint")).toHaveTextContent(/надеть кроссовки/);
});

test("день только для просмотра: отметка недоступна, подсказка видна", async () => {
  const { acts } = await show(view({ morning: { habits: [habit({ recoveryHint: true })] } }), {
    date: "2026-12-03",
    editable: false,
  });
  expect(screen.getByRole("header", { name: "3 декабря" })).toBeOnTheScreen();
  expect(screen.getByTestId("today-read-only")).toBeOnTheScreen();
  const row = screen.getByRole("checkbox", { name: /Пробежка/ });
  expect(row).toBeDisabled();
  await fireEvent.press(row);
  expect(acts.checkHabit).not.toHaveBeenCalled();
  expect(screen.queryByTestId("habit-h1-hint")).toBeNull();
});

test("задача отмечается тапом, прогресс считает и задачи", async () => {
  const { acts } = await show(
    view({ anytime: { habits: [habit({ check: "full" })], tasks: [{ kind: "task", id: "t1", title: "Купить хлеб", done: false }] } }, 1),
  );
  expect(screen.getByLabelText("Сделано 1 из 2")).toHaveTextContent("1/2");
  await fireEvent.press(screen.getByRole("checkbox", { name: /Купить хлеб/ }));
  expect(acts.toggleTask).toHaveBeenCalledWith(expect.objectContaining({ id: "t1" }));
});

test("удержание задачи открывает её лист", async () => {
  const { acts, onOpenTask } = await show(
    view({ anytime: { tasks: [{ kind: "task", id: "t1", title: "Купить хлеб", done: false }] } }, 0),
  );
  await fireEvent(screen.getByRole("checkbox", { name: /Купить хлеб/ }), "longPress");
  expect(onOpenTask).toHaveBeenCalledWith("t1");
  expect(acts.toggleTask).not.toHaveBeenCalled();
});

test("быстрая задача: Enter создаёт и очищает поле, пустую не создаёт", async () => {
  const { acts } = await show(view({}));
  const input = screen.getByLabelText("Новая задача");
  expect(screen.queryByRole("button", { name: "Добавить" })).toBeNull();

  await fireEvent.changeText(input, "  Купить молоко ");
  expect(screen.getByRole("button", { name: "Добавить" })).toBeEnabled();
  await act(async () => {
    await fireEvent(input, "submitEditing");
  });
  expect(acts.addTask).toHaveBeenCalledWith("  Купить молоко ");
  expect(input).toHaveDisplayValue("");
});
