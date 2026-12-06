// Онбординг на настоящей БД (LokiJS): куда ведёт старт, шаг идентичности
// и шаг напоминаний. Системный запрос уведомлений подменён.
import type { Database } from "@nozbe/watermelondb";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import { createTestClock, createTestDatabase } from "../../../entities/database/testDb";
import { createHabitRepo } from "../../../entities/habit";
import { createIdentityRepo } from "../../../entities/identity";
import { createSettingsRepo } from "../../../entities/settings";
import { requestNotificationPermission } from "../../../shared/lib/notifications";
import { ThemeProvider } from "../../../shared/theme";
import { resolveStartRoute } from "../model/useStartRoute";
import { IdentityStepScreen } from "../ui/IdentityStepScreen";
import { RemindersStepScreen } from "../ui/RemindersStepScreen";

let mockDb: Database | null = null;
jest.mock("../../../entities/database", () => ({ getDatabase: () => mockDb }));
jest.mock("../../../shared/lib/notifications", () => ({ requestNotificationPermission: jest.fn() }));
jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const askSystem = jest.mocked(requestNotificationPermission);
const clock = createTestClock();

beforeEach(() => {
  mockDb = createTestDatabase(clock);
  askSystem.mockReset();
});

function db(): Database {
  if (mockDb === null) throw new Error("no db");
  return mockDb;
}

async function show(ui: React.ReactElement) {
  await render(<ThemeProvider preference="dark">{ui}</ThemeProvider>);
}

describe("старт приложения", () => {
  test("без данных — идентичность, с идентичностью — привычка, с привычкой — «Сегодня»", async () => {
    expect(await resolveStartRoute(db())).toBe("/onboarding/identity");
    const identity = await createIdentityRepo(db(), clock).create("Я бегаю");
    expect(await resolveStartRoute(db())).toBe("/onboarding/habit");
    const habits = createHabitRepo(db(), clock, (s) => s);
    const habit = await habits.create(
      { identityId: identity.id, action: "бег", miniAction: "кроссовки", dayPart: "morning", schedule: { kind: "daily" }, startDate: "2026-12-05" },
      "2026-12-05",
    );
    expect(await resolveStartRoute(db())).toBe("/today");
    // Удалённая привычка не возвращает в онбординг
    await habits.remove(habit.id);
    expect(await resolveStartRoute(db())).toBe("/today");
  });
});

describe("шаг идентичности (FR-ONB-01)", () => {
  test("без выбора дальше нельзя, готовый вариант создаёт идентичность", async () => {
    const onDone = jest.fn();
    await show(<IdentityStepScreen step={1} total={3} onDone={onDone} />);
    expect(screen.getAllByRole("radio")).toHaveLength(6);

    await fireEvent.press(screen.getByTestId("onboarding-next"));
    expect(screen.getByText("Выберите вариант или напишите свой")).toBeOnTheScreen();
    expect(onDone).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("radio", { name: "Я — человек, который много читает" }));
    await fireEvent.press(screen.getByTestId("onboarding-next"));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    const [identity] = await createIdentityRepo(db()).queryActive().fetch();
    expect(identity?.title).toBe("Я — человек, который много читает");
  });

  test("свой текст важнее варианта; повторное «Дальше» переименовывает, а не плодит", async () => {
    const onDone = jest.fn();
    await show(<IdentityStepScreen step={1} total={3} onDone={onDone} />);
    await fireEvent.press(screen.getByTestId("identity-preset-health"));
    await fireEvent.changeText(screen.getByTestId("identity-custom"), "  Я — человек, который рисует ");
    expect(screen.getByTestId("identity-preset-health")).not.toBeChecked();
    await fireEvent.press(screen.getByTestId("onboarding-next"));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));

    await fireEvent.changeText(screen.getByTestId("identity-custom"), "Я — человек, который поёт");
    await fireEvent.press(screen.getByTestId("onboarding-next"));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(2));
    const all = await createIdentityRepo(db()).queryActive().fetch();
    expect(all.map((i) => i.title)).toEqual(["Я — человек, который поёт"]);
  });
});

describe("шаг напоминаний (FR-ONB-03)", () => {
  async function remindersEnabled() {
    const [settings] = await createSettingsRepo(db()).query().fetch();
    return settings?.remindersEnabled;
  }

  test("разрешение включает напоминания и показывает итог", async () => {
    askSystem.mockResolvedValue("granted");
    const onDone = jest.fn();
    await show(<RemindersStepScreen step={3} total={3} onDone={onDone} />);
    await fireEvent.press(screen.getByTestId("reminders-allow"));
    await waitFor(() => expect(screen.getByTestId("reminders-granted")).toBeOnTheScreen());
    expect(await remindersEnabled()).toBe(true);
    await fireEvent.press(screen.getByTestId("reminders-finish"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  test("отказ системы не блокирует: напоминания выключены, можно идти дальше", async () => {
    askSystem.mockResolvedValue("denied");
    const onDone = jest.fn();
    await show(<RemindersStepScreen step={3} total={3} onDone={onDone} />);
    await fireEvent.press(screen.getByTestId("reminders-allow"));
    await waitFor(() => expect(screen.getByTestId("reminders-denied")).toBeOnTheScreen());
    expect(await remindersEnabled()).toBe(false);
    await fireEvent.press(screen.getByTestId("reminders-finish"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  test("«Не сейчас» сразу ведёт дальше без системного запроса", async () => {
    const onDone = jest.fn();
    await show(<RemindersStepScreen step={3} total={3} onDone={onDone} />);
    await fireEvent.press(screen.getByTestId("reminders-skip"));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(askSystem).not.toHaveBeenCalled();
    expect(await remindersEnabled()).toBe(false);
  });
});
