import { View } from "react-native";

import { format } from "../i18n/format";
import { ru } from "../i18n/ru";
import { makeStyles } from "../theme";
import { AppText } from "./AppText";

type Props = {
  /** Номер шага с 1. */
  step: number;
  total: number;
};

/** Шаги сценария: полоски прогресса и подпись «Шаг 2 из 3». */
export function StepHeader({ step, total }: Props) {
  const styles = useStyles();
  const label = format(ru.common.step, { step, total });
  return (
    <View style={styles.root} accessible accessibilityLabel={label} testID="step-header">
      <View style={styles.bars}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.bar, i < step ? styles.done : null]} />
        ))}
      </View>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { gap: t.spacing.sm },
  bars: { flexDirection: "row", gap: t.spacing.xs },
  bar: { flex: 1, height: 4, borderRadius: t.radius.full, backgroundColor: t.colors.border },
  done: { backgroundColor: t.colors.accent },
}));
