import { Pressable } from "react-native";

import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
};

/** Вариант выбора во всю ширину: длинный текст переносится, а не режется. */
export function ChoiceCard({ label, selected, onPress, testID }: Props) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
    >
      <AppText variant="label" style={selected ? styles.labelSelected : styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    minHeight: t.minTouchTarget,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: t.spacing.md,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surfaceRaised,
    justifyContent: "center",
  },
  selected: { backgroundColor: t.colors.accent, borderColor: t.colors.accent },
  pressed: { opacity: 0.85 },
  label: { color: t.colors.text },
  labelSelected: { color: t.colors.onAccent },
}));
