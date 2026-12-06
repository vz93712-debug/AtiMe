import { Pressable } from "react-native";

import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** radio — один из группы, checkbox — несколько, button — действие. */
  role: "radio" | "checkbox" | "button";
  /** Подпись для TalkBack, если на чипе сокращение (ПН → понедельник). */
  accessibilityLabel?: string;
  /** cell — ячейка ряда равной ширины (дни недели). */
  cell?: boolean;
  /** Группа не заполнена: красный контур у невыбранного чипа. */
  invalid?: boolean;
  testID?: string;
};

/** Чип выбора в духе v1: контур на поверхности, выбранный — на акценте. */
export function Chip({
  label,
  selected,
  onPress,
  role,
  accessibilityLabel,
  cell = false,
  invalid = false,
  testID,
}: Props) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={role === "button" ? undefined : { checked: selected }}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        cell && styles.cell,
        invalid && !selected && styles.invalid,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <AppText variant="label" style={selected ? styles.labelSelected : styles.label} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  chip: {
    minHeight: t.minTouchTarget,
    minWidth: t.minTouchTarget,
    paddingHorizontal: t.spacing.lg,
    borderRadius: t.radius.full,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  cell: { flex: 1, minWidth: 0, paddingHorizontal: 0, borderRadius: t.radius.md },
  invalid: { borderColor: t.colors.danger },
  selected: { backgroundColor: t.colors.accent, borderColor: t.colors.accent },
  pressed: { opacity: 0.85 },
  label: { color: t.colors.text },
  labelSelected: { color: t.colors.onAccent },
}));
