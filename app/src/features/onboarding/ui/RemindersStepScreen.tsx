import { useState } from "react";
import { View } from "react-native";

import { requestNotificationPermission } from "../../../shared/lib/notifications";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Button } from "../../../shared/ui";
import { useOnboardingActions } from "../model/useOnboardingActions";
import { OnboardingFrame } from "./OnboardingFrame";

const t = ru.onboarding.reminders;

type Answer = "ask" | "granted" | "denied";

type Props = {
  step: number;
  total: number;
  /** Онбординг закончен: на «Сегодня». */
  onDone: () => void;
};

/** Онбординг, напоминания (FR-ONB-03): вопрос после привычки, отказ не блокирует. */
export function RemindersStepScreen({ step, total, onDone }: Props) {
  const styles = useStyles();
  const actions = useOnboardingActions();
  const [answer, setAnswer] = useState<Answer>("ask");
  const [busy, setBusy] = useState(false);

  const allow = async () => {
    setBusy(true);
    let result: Answer = "denied";
    try {
      result = await requestNotificationPermission();
    } catch (err: unknown) {
      console.error("[onboarding] запрос уведомлений не удался", err);
    }
    await actions.setReminders(result === "granted");
    setBusy(false);
    setAnswer(result);
  };

  const skip = async () => {
    await actions.setReminders(false);
    onDone();
  };

  const footer =
    answer === "ask" ? (
      <>
        <Button label={t.allow} onPress={() => void allow()} loading={busy} testID="reminders-allow" />
        <Button label={t.skip} onPress={() => void skip()} variant="ghost" testID="reminders-skip" />
      </>
    ) : (
      <Button label={t.finish} onPress={onDone} testID="reminders-finish" />
    );

  return (
    <OnboardingFrame step={step} total={total} title={t.title} body={t.body} footer={footer} testID="onboarding-reminders">
      {answer === "ask" ? null : (
        <View style={styles.result} testID={`reminders-${answer}`}>
          <AppText tone={answer === "granted" ? "success" : "secondary"} accessibilityLiveRegion="polite">
            {answer === "granted" ? t.granted : t.denied}
          </AppText>
        </View>
      )}
    </OnboardingFrame>
  );
}

const useStyles = makeStyles((th) => ({
  result: {
    padding: th.spacing.lg,
    borderRadius: th.radius.lg,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surface,
  },
}));
