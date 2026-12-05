import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { ThemeProvider, darkColors, lightColors, type ColorScheme } from "../../theme";
import { AppText, Button, Card, EmptyState } from "..";

function renderIn(scheme: ColorScheme, ui: React.ReactElement) {
  return render(<ThemeProvider preference={scheme}>{ui}</ThemeProvider>);
}

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>;

describe("AppText", () => {
  test("цвет берётся из темы по тону", async () => {
    await renderIn("light", <AppText tone="secondary">{"текст"}</AppText>);
    expect(flat(screen.getByText("текст")).color).toBe(lightColors.textSecondary);
  });

  test("заголовок доступен TalkBack как header", async () => {
    await renderIn("dark", <AppText variant="title">{"Сегодня"}</AppText>);
    expect(screen.getByRole("header", { name: "Сегодня" })).toBeOnTheScreen();
  });
});

describe("Button", () => {
  test("нажатие вызывает обработчик", async () => {
    const onPress = jest.fn();
    await renderIn("dark", <Button label="Сохранить" onPress={onPress} />);
    await fireEvent.press(screen.getByRole("button", { name: "Сохранить" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test("недоступная кнопка не нажимается и помечена для TalkBack", async () => {
    const onPress = jest.fn();
    await renderIn("dark", <Button label="Сохранить" onPress={onPress} disabled />);
    const button = screen.getByRole("button", { name: "Сохранить" });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  test("во время загрузки кнопка занята и сохраняет подпись", async () => {
    const onPress = jest.fn();
    await renderIn("light", <Button label="Сохранить" onPress={onPress} loading />);
    const button = screen.getByRole("button", { name: "Сохранить" });
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
  });

  test.each([
    ["primary", "accent", "onAccent"],
    ["secondary", "accentSoft", "onAccentSoft"],
    ["danger", "danger", "onDanger"],
  ] as const)("вариант %s: фон %s, подпись %s", async (variant, bg, fg) => {
    await renderIn("dark", <Button label="Ок" onPress={() => {}} variant={variant} />);
    expect(flat(screen.getByRole("button")).backgroundColor).toBe(darkColors[bg]);
    expect(flat(screen.getByText("Ок")).color).toBe(darkColors[fg]);
  });

  test("зона нажатия не меньше 48 dp (NFR-08)", async () => {
    await renderIn("dark", <Button label="Ок" onPress={() => {}} variant="ghost" />);
    const style = flat(screen.getByRole("button"));
    expect(style.minHeight).toBeGreaterThanOrEqual(48);
    expect(style.minWidth).toBeGreaterThanOrEqual(48);
  });
});

describe("Card", () => {
  test("без обработчика — не кнопка", async () => {
    await renderIn("dark", <Card testID="card">{<AppText>{"Пробежка"}</AppText>}</Card>);
    expect(screen.queryByRole("button")).toBeNull();
    expect(flat(screen.getByTestId("card")).backgroundColor).toBe(darkColors.surfaceRaised);
  });

  test("с обработчиком — кнопка с подписью", async () => {
    const onPress = jest.fn();
    await renderIn(
      "light",
      <Card onPress={onPress} accessibilityLabel="Открыть привычку">
        <AppText>{"Пробежка"}</AppText>
      </Card>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Открыть привычку" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("EmptyState", () => {
  test("показывает заголовок, текст и действия", async () => {
    const add = jest.fn();
    const later = jest.fn();
    await renderIn(
      "dark",
      <EmptyState
        title="На сегодня всё"
        body="Новых дел нет"
        action={{ label: "Добавить задачу", onPress: add }}
        secondaryAction={{ label: "Позже", onPress: later }}
      />,
    );
    expect(screen.getByRole("header", { name: "На сегодня всё" })).toBeOnTheScreen();
    expect(screen.getByText("Новых дел нет")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Добавить задачу" }));
    await fireEvent.press(screen.getByRole("button", { name: "Позже" }));
    expect(add).toHaveBeenCalledTimes(1);
    expect(later).toHaveBeenCalledTimes(1);
  });

  test("без действий кнопок нет", async () => {
    await renderIn("dark", <EmptyState title="Пусто" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
