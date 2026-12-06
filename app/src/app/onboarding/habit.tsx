// Шаг 2 онбординга собирается из фичи привычек: запись та же, что в редакторе.
import { useRouter } from "expo-router";

import { FirstHabitScreen } from "../../features/habits";
import { ONBOARDING_STEPS } from "../../features/onboarding";

export default function OnboardingHabit() {
  const router = useRouter();
  // replace: после создания привычки назад к форме не вернуться и не создать вторую
  return <FirstHabitScreen step={2} total={ONBOARDING_STEPS} onDone={() => router.replace("/onboarding/reminders")} />;
}
