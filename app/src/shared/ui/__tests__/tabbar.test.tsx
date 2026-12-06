import { fireEvent, render, screen } from "@testing-library/react-native";

import { ThemeProvider, darkColors } from "../../theme";
import { TabBar, useToastStore, type TabItem } from "..";

jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const items: TabItem[] = [
  { key: "today", label: "Сегодня", icon: { ios: "calendar", android: "today" } },
  { key: "inbox", label: "Инбокс", icon: { ios: "tray", android: "inbox" }, badge: 3, badgeLabel: "Инбокс, задач: 3" },
];

test("вкладки: выбранная отмечена, значок с числом, нажатие выбирает", async () => {
  const onSelect = jest.fn();
  const { unmount } = await render(
    <ThemeProvider preference="dark">
      <TabBar items={items} active="today" onSelect={onSelect} />
    </ThemeProvider>,
  );
  expect(screen.getByRole("tab", { name: "Сегодня" })).toBeSelected();
  expect(screen.getByText("Сегодня")).toHaveStyle({ color: darkColors.accent });
  const inbox = screen.getByRole("tab", { name: "Инбокс, задач: 3" });
  expect(inbox).not.toBeSelected();
  expect(screen.getByText("3")).toBeOnTheScreen();
  await fireEvent.press(inbox);
  expect(onSelect).toHaveBeenCalledWith("inbox");

  // Пока панель на экране, тосты встают над ней
  expect(useToastStore.getState().bottomOffset).toBeGreaterThan(0);
  await unmount();
  expect(useToastStore.getState().bottomOffset).toBe(0);
});

test("без задач значка нет", async () => {
  await render(
    <ThemeProvider preference="light">
      <TabBar items={[{ ...items[1]!, badge: 0 }]} active="inbox" onSelect={jest.fn()} />
    </ThemeProvider>,
  );
  expect(screen.getByRole("tab", { name: "Инбокс" })).toBeSelected();
  expect(screen.queryByText("0")).toBeNull();
});
