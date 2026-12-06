import { useRouter } from "expo-router";

import { IdentityStepScreen, ONBOARDING_STEPS } from "../../features/onboarding";

export default function OnboardingIdentity() {
  const router = useRouter();
  return <IdentityStepScreen step={1} total={ONBOARDING_STEPS} onDone={() => router.push("/onboarding/habit")} />;
}
