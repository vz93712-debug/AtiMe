import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { makeStyles } from "../../../shared/theme";
import { AppText, StepHeader } from "../../../shared/ui";

type Props = {
  step: number;
  total: number;
  title: string;
  body: string;
  children: ReactNode;
  /** Кнопки внизу экрана, над клавиатурой. */
  footer: ReactNode;
  testID?: string;
};

/** Каркас шага онбординга: шаги, заголовок, пояснение, содержимое, кнопки внизу. */
export function OnboardingFrame({ step, total, title, body, children, footer, testID }: Props) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]} testID={testID}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <StepHeader step={step} total={total} />
          <View style={styles.intro}>
            <AppText variant="title">{title}</AppText>
            <AppText tone="secondary">{body}</AppText>
          </View>
          {children}
        </ScrollView>
        <View style={styles.footer}>{footer}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  fill: { flex: 1 },
  content: { padding: t.spacing.xl, gap: t.spacing.xl },
  intro: { gap: t.spacing.sm },
  footer: {
    gap: t.spacing.sm,
    paddingHorizontal: t.spacing.xl,
    paddingTop: t.spacing.md,
    paddingBottom: t.spacing.lg,
    borderTopWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.background,
  },
}));
