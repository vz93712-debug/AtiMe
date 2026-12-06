// Маршруты онбординга: после создания привычки шаги 1–2 уходят из истории,
// иначе «назад» с шага 3 вернёт к форме и позволит создать вторую привычку.
import { act, fireEvent, renderRouter, screen, testRouter } from "expo-router/testing-library";
import { Pressable } from "react-native";

import OnboardingHabit from "../app/onboarding/habit";
import OnboardingIdentity from "../app/onboarding/identity";
import OnboardingReminders from "../app/onboarding/reminders";

// Экраны фич заменены кнопкой «готово»: проверяется только навигация маршрутов
function mockStep(testID: string) {
  return function Step({ onDone }: { onDone: () => void }) {
    return <Pressable testID={testID} onPress={onDone} />;
  };
}
jest.mock("../features/onboarding", () => ({
  ONBOARDING_STEPS: 3,
  IdentityStepScreen: mockStep("identity-done"),
  RemindersStepScreen: mockStep("reminders-done"),
}));
jest.mock("../features/habits", () => ({ FirstHabitScreen: mockStep("habit-done") }));

const routes = {
  "onboarding/identity": OnboardingIdentity,
  "onboarding/habit": OnboardingHabit,
  "onboarding/reminders": OnboardingReminders,
  today: () => null,
};

test("после первой привычки «назад» не возвращает к шагам 1–2", async () => {
  const router = await renderRouter(routes, { initialUrl: "/onboarding/identity" });

  await fireEvent.press(screen.getByTestId("identity-done"));
  expect(router.getPathname()).toBe("/onboarding/habit");
  expect(testRouter.canGoBack()).toBe(true);

  await fireEvent.press(screen.getByTestId("habit-done"));
  expect(router.getPathname()).toBe("/onboarding/reminders");
  expect(testRouter.canGoBack()).toBe(false);

  await fireEvent.press(screen.getByTestId("reminders-done"));
  expect(router.getPathname()).toBe("/today");
  expect(testRouter.canGoBack()).toBe(false);
});

test("онбординг, продолженный со шага 2, тоже уходит из истории", async () => {
  const router = await renderRouter(routes, { initialUrl: "/onboarding/habit" });
  await act(async () => {
    await fireEvent.press(screen.getByTestId("habit-done"));
  });
  expect(router.getPathname()).toBe("/onboarding/reminders");
  expect(testRouter.canGoBack()).toBe(false);
});
