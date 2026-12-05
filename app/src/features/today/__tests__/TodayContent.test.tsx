// Экран «Сегодня» по готовой модели: состояния и жесты отметки.
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { ThemeProvider } from "../../../shared/theme";
import type { TodayActions } from "../model/useTodayActions";
import type { TodayHabitItem, TodayView } from "../model/view";
import { TodayContent, dateTitle } from "../ui/TodayContent";

jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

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

function actions(): jest.Mocked<TodayActions> {
  return {
    checkHabit: jest.fn<Promise<void>, Parameters<TodayActions["checkHabit"]>>(async () => undefined),
    toggleTask: jest.fn<Promise<void>, Parameters<TodayActions["toggleTask"]>>(async () => undefined),
    addTask: jest.fn<Promise<boolean>, Parameters<TodayActions["addTask"]>>(async () => true),
  };
}

async function show(view: TodayView, acts = actions()) {
  await render(
    <ThemeProvider preference="dark">
      <TodayContent today="2026-12-05" view={view} actions={acts} />
    </ThemeProvider>,
  );
  return acts;
}

test("дата в заголовке — по-русски без вычислений", () => {
  expect(dateTitle("2026-12-05")).toBe("5 декабря");
  expect(dateTitle("2027-01-31")).toBe("31 января");
});

test("пустой день показывает пустое состояние и поле задачи", async () => {
  await show({ sections: [], total: 0, done: 0 });
  expect(screen.getByTestId("today-empty")).toBeOnTheScreen();
  expect(screen.queryByTestId("today-progress")).toBeNull();
  expect(screen.getByLabelText("Новая задача")).toBeOnTheScreen();
});

test("тап — полная отметка, удержание и действие TalkBack — двухминутная", async () => {
  const item = habit();
  const acts = await show({ sections: [{ dayPart: "morning", items: [item] }], total: 1, done: 0 });
  const row = screen.getByRole("checkbox", { name: /Пробежка/ });
  expect(row).not.toBeChecked();
  expect(screen.getByText("Утро")).toBeOnTheScreen();
  expect(screen.getByText("Серия: 3")).toBeOnTheScreen();

  await fireEvent.press(row);
  await fireEvent(row, "longPress");
  await fireEvent(row, "accessibilityAction", { nativeEvent: { actionName: "mini" } });
  expect(acts.checkHabit.mock.calls.map(([, gesture]) => gesture)).toEqual(["tap", "long_press", "long_press"]);
});

test("двухминутная отметка видна не только цветом", async () => {
  await show({
    sections: [{ dayPart: "evening", items: [habit({ check: "mini" })] }],
    total: 1,
    done: 1,
  });
  expect(screen.getByRole("checkbox", { name: /Пробежка/ })).toBePartiallyChecked();
  expect(screen.getByText("Сделана двухминутная версия")).toBeOnTheScreen();
  expect(screen.getByTestId("today-all-done")).toBeOnTheScreen();
});

test("в восстановлении — подсказка с двухминутной версией (FR-TOD-02)", async () => {
  await show({
    sections: [{ dayPart: "morning", items: [habit({ state: "recovery", recoveryHint: true })] }],
    total: 1,
    done: 0,
  });
  expect(screen.getByTestId("habit-h1-hint")).toHaveTextContent(/надеть кроссовки/);
});

test("задача отмечается тапом, прогресс считает и задачи", async () => {
  const acts = await show({
    sections: [{ dayPart: "anytime", items: [habit({ check: "full" }), { kind: "task", id: "t1", title: "Купить хлеб", done: false }] }],
    total: 2,
    done: 1,
  });
  expect(screen.getByTestId("today-progress")).toHaveTextContent("Сделано 1 из 2");
  await fireEvent.press(screen.getByRole("checkbox", { name: /Купить хлеб/ }));
  expect(acts.toggleTask).toHaveBeenCalledWith(expect.objectContaining({ id: "t1" }));
});

test("быстрая задача: Enter создаёт и очищает поле, пустую не создаёт", async () => {
  const acts = await show({ sections: [], total: 0, done: 0 });
  const input = screen.getByLabelText("Новая задача");
  expect(screen.getByRole("button", { name: "Добавить" })).toBeDisabled();

  await fireEvent.changeText(input, "  Купить молоко ");
  await act(async () => {
    await fireEvent(input, "submitEditing");
  });
  expect(acts.addTask).toHaveBeenCalledWith("  Купить молоко ");
  expect(input).toHaveDisplayValue("");
});
