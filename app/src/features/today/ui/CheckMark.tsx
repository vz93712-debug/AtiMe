import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";

type Props = {
  /** circle — привычка, square — задача (как в v1) */
  shape: "circle" | "square";
  state: "none" | "full" | "mini";
  disabled?: boolean;
};

/** Отметка справа на карточке: пустой контур, ✓ на акценте или ✓ на мягком акценте. */
export function CheckMark({ shape, state, disabled = false }: Props) {
  const styles = useStyles();
  return (
    <View
      style={[
        styles.box,
        shape === "circle" ? styles.circle : styles.square,
        state === "full" && styles.full,
        state === "mini" && styles.mini,
        // На днях для просмотра бледнеет только пустой контур: поставленные
        // отметки остаются читаемыми как история.
        disabled && state === "none" && styles.disabled,
      ]}
    >
      {state === "none" ? null : (
        <AppText style={state === "full" ? styles.glyphFull : styles.glyphMini}>{ru.today.habit.checkGlyph}</AppText>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  box: {
    width: 26,
    height: 26,
    borderWidth: 2,
    borderColor: t.colors.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: { borderRadius: t.radius.full },
  square: { borderRadius: 6 },
  full: { backgroundColor: t.colors.accent, borderColor: t.colors.accent },
  mini: { backgroundColor: t.colors.accentSoft, borderColor: t.colors.accent },
  disabled: { opacity: 0.4 },
  glyphFull: { ...t.typography.label, color: t.colors.onAccent },
  glyphMini: { ...t.typography.label, color: t.colors.onAccentSoft },
}));
