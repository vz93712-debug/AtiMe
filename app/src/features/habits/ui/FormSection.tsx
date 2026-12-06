import type { ReactNode } from "react";
import { View } from "react-native";

import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";

type Props = {
  title: string;
  children: ReactNode;
  /** Ошибка под группой выбора; у полей ввода ошибку рисует TextField. */
  error?: string;
  /** Положение секции в форме: к ней прокручивается первая ошибка. */
  onLayoutY?: (y: number) => void;
  testID?: string;
};

/** Секция формы: заголовок капсом с линией, как блоки частей дня в v1. */
export function FormSection({ title, children, error, onLayoutY, testID }: Props) {
  const styles = useStyles();
  return (
    <View
      style={styles.section}
      testID={testID}
      onLayout={onLayoutY ? (e) => onLayoutY(e.nativeEvent.layout.y) : undefined}
    >
      <View style={styles.header}>
        <AppText accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        <View style={styles.line} />
      </View>
      {children}
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  section: { gap: t.spacing.md },
  header: { flexDirection: "row", alignItems: "center", gap: t.spacing.lg },
  title: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: t.colors.textSecondary,
  },
  line: { flex: 1, height: 1, backgroundColor: t.colors.border },
}));
