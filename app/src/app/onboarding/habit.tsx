// Шаг 2 онбординга собирается из фичи привычек: запись та же, что в редакторе.
import { useRouter } from "expo-router";

import { FirstHabitScreen } from "../../features/habits";
import { ONBOARDING_STEPS } from "../../features/onboarding";

export default function OnboardingHabit() {
  const router = useRouter();
  const next = () => {
    // Шаги 1–2 уходят из истории: «назад» с шага 3 не вернёт к формам и не даст создать вторую привычку
    if (router.canDismiss()) router.dismissAll();
    router.replace("/onboarding/reminders");
  };
  return <FirstHabitScreen step={2} total={ONBOARDING_STEPS} onDone={next} />;
}
