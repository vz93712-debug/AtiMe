import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { ThemeProvider } from "../../theme";
import {
  TOAST_DURATION_MS,
  ToastHost,
  UNDO_TOAST_DURATION_MS,
  hideToast,
  showToast,
  useToastStore,
} from "..";

jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

async function renderHost() {
  await render(
    <ThemeProvider preference="dark">
      <ToastHost />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  hideToast();
});
afterEach(() => jest.useRealTimers());

describe("toast-store", () => {
  test("без действия живёт 4 с, с «Отменить» — 5 с (FR-TSK-04)", () => {
    showToast({ message: "Сохранено" });
    expect(useToastStore.getState().current?.durationMs).toBe(TOAST_DURATION_MS);
    showToast({ message: "Удалено", actionLabel: "Отменить", onAction: () => {} });
    expect(useToastStore.getState().current?.durationMs).toBe(UNDO_TOAST_DURATION_MS);
  });

  test("новый тост заменяет старый; hide по старому id его не трогает", () => {
    const first = showToast({ message: "Первый" });
    showToast({ message: "Второй" });
    hideToast(first);
    expect(useToastStore.getState().current?.message).toBe("Второй");
  });
});

describe("ToastHost", () => {
  test("пусто, пока тостов нет", async () => {
    await renderHost();
    expect(screen.queryByTestId("toast")).toBeNull();
  });

  test("показывает тост и прячет его по таймеру", async () => {
    await renderHost();
    await act(async () => {
      showToast({ message: "Задача создана" });
    });
    expect(screen.getByTestId("toast")).toHaveTextContent("Задача создана");
    await act(async () => {
      jest.advanceTimersByTime(TOAST_DURATION_MS - 1);
    });
    expect(screen.getByTestId("toast")).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.queryByTestId("toast")).toBeNull();
  });

  test("«Отменить» вызывает действие и сразу прячет тост", async () => {
    const undo = jest.fn();
    await renderHost();
    await act(async () => {
      showToast({ message: "Задача удалена", actionLabel: "Отменить", onAction: undo });
    });
    await fireEvent.press(screen.getByRole("button", { name: "Отменить" }));
    expect(undo).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("toast")).toBeNull();
  });

  test("после 5 с «Отменить» уже недоступно", async () => {
    const undo = jest.fn();
    await renderHost();
    await act(async () => {
      showToast({ message: "Задача удалена", actionLabel: "Отменить", onAction: undo });
    });
    await act(async () => {
      jest.advanceTimersByTime(UNDO_TOAST_DURATION_MS);
    });
    expect(screen.queryByRole("button", { name: "Отменить" })).toBeNull();
    expect(undo).not.toHaveBeenCalled();
  });
});
