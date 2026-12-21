// Вкладка «Привычки» на настоящей БД (LokiJS): группы по частям дня, архив,
// переход в редактор.
import type { Database } from "@nozbe/watermelondb";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import { acceptSchedule, createTestClock, createTestDatabase } from "../../../entities/database/testDb";
import { createHabitRepo } from "../../../entities/habit";
import { createIdentityRepo } from "../../../entities/identity";
import { ThemeProvider } from "../../../shared/theme";
import { groupByDayPart } from "../model/useHabitsList";
import { HabitsListScreen } from "../ui/HabitsListScreen";

let mockDb: Database | null = null;
const mockPush = jest.fn();

jest.mock("../../../entities/database", () => ({ getDatabase: () => mockDb }));
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

beforeEach(() => mockPush.mockClear());

test("части дня идут в порядке суток, пустые пропускаются", () => {
  const habit = (id: string, dayPart: "morning" | "evening" | "anytime", position: number) => ({
    id,
    action: id,
    miniAction: id,
    dayPart,
    position,
  });
  const sections = groupByDayPart([habit("в1", "evening", 1), habit("у", "morning", 0), habit("в0", "evening", 0)]);
  expect(sections.map((s) => [s.dayPart, s.habits.map((h) => h.id)])).toEqual([
    ["morning", ["у"]],
    ["evening", ["в0", "в1"]],
  ]);
});

async function seed() {
  const clock = createTestClock();
  const db = createTestDatabase(clock);
  const identity = await createIdentityRepo(db, clock).create("Я много читаю");
  const repo = createHabitRepo(db, clock, acceptSchedule);
  const base = { identityId: identity.id, schedule: { kind: "daily" as const }, startDate: "2026-12-01" };
  const reading = await repo.create({ ...base, action: "Читать 20 минут", miniAction: "открыть книгу", dayPart: "evening" }, "2026-12-05");
  const water = await repo.create({ ...base, action: "Стакан воды", miniAction: "налить воду", dayPart: "morning" }, "2026-12-05");
  mockDb = db;
  return { repo, reading, water };
}

async function show() {
  await render(
    <ThemeProvider preference="dark">
      <HabitsListScreen />
    </ThemeProvider>,
  );
}

test("список по частям дня, архив отдельно, тап открывает редактор", async () => {
  const { repo, reading, water } = await seed();
  await show();
  await waitFor(() => expect(screen.getByTestId(`habit-card-${water.id}`)).toBeOnTheScreen());
  expect(screen.getByText("Две минуты: открыть книгу")).toBeOnTheScreen();
  expect(screen.queryByTestId("habits-archived")).toBeNull();

  await act(async () => {
    await repo.archive(reading.id);
  });
  await waitFor(() => expect(screen.getByTestId("habits-archived")).toBeOnTheScreen());
  expect(screen.queryByTestId("habits-evening")).toBeNull();

  await fireEvent.press(screen.getByTestId(`habit-card-${reading.id}`));
  expect(mockPush).toHaveBeenCalledWith({ pathname: "/habit/edit", params: { id: reading.id } });
  await fireEvent.press(screen.getByTestId("habits-add"));
  expect(mockPush).toHaveBeenLastCalledWith("/habit/edit");
});

test("без привычек — пустое состояние с кнопкой", async () => {
  mockDb = createTestDatabase(createTestClock());
  await show();
  await waitFor(() => expect(screen.getByTestId("habits-empty")).toBeOnTheScreen());
  await fireEvent.press(screen.getAllByRole("button", { name: "Новая привычка" })[1]!);
  expect(mockPush).toHaveBeenCalledWith("/habit/edit");
});
