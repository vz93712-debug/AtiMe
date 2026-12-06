import { useRouter } from "expo-router";

import { ONBOARDING_STEPS, RemindersStepScreen } from "../../features/onboarding";

export default function OnboardingReminders() {
  const router = useRouter();
  const finish = () => {
    // Онбординг уходит из истории: «назад» с «Сегодня» не вернёт к шагам
    if (router.canDismiss()) router.dismissAll();
    router.replace("/today");
  };
  return <RemindersStepScreen step={3} total={ONBOARDING_STEPS} onDone={finish} />;
}
