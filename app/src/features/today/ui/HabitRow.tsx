import { View } from "react-native";

import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Card } from "../../../shared/ui";
import type { CheckGesture, TodayHabitItem } from "../model/view";

const t = ru.today.habit;
const MINI_ACTION = "mini";

type Props = {
  item: TodayHabitItem;
  onCheck: (item: TodayHabitItem, gesture: CheckGesture) => void;
};

function statusText(item: TodayHabitItem): string {
  if (item.check === "full") return t.checkedFull;
  if (item.check === "mini") return t.checkedMini;
  return t.notChecked;
}

/** Привычка на «Сегодня» (FR-HAB-05): тап — полная, удержание — двухминутная. */
export function HabitRow({ item, onCheck }: Props) {
  const styles = useStyles();
  const checked = item.check !== null;
  const details = [
    item.anchor ? format(t.anchor, { anchor: item.anchor }) : null,
    item.streak > 0 ? format(t.streak, { n: item.streak }) : null,
    item.weekProgress ? format(t.weekProgress, item.weekProgress) : null,
  ].filter((line): line is string => line !== null);

  return (
    <Card
      accessibilityRole="checkbox"
      accessibilityLabel={[item.action, statusText(item), ...details].join(". ")}
      accessibilityHint={checked ? t.hintChecked : t.hint}
      accessibilityState={{ checked: item.check === "mini" ? "mixed" : checked }}
      accessibilityActions={[{ name: MINI_ACTION, label: t.miniAction }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === MINI_ACTION) onCheck(item, "long_press");
      }}
      onPress={() => onCheck(item, "tap")}
      onLongPress={() => onCheck(item, "long_press")}
      testID={`habit-${item.id}`}
    >
      <View style={styles.row}>
        <View
          style={[styles.mark, item.check === "full" && styles.markFull, item.check === "mini" && styles.markMini]}
        >
          {checked ? (
            <AppText style={item.check === "full" ? styles.glyphFull : styles.glyphMini}>{t.checkGlyph}</AppText>
          ) : null}
        </View>
        <View style={styles.text}>
          <AppText variant="label">{item.action}</AppText>
          {checked ? (
            <AppText variant="caption" tone="success">
              {statusText(item)}
            </AppText>
          ) : null}
          {details.map((line) => (
            <AppText key={line} variant="caption" tone="secondary">
              {line}
            </AppText>
          ))}
        </View>
      </View>
      {item.recoveryHint ? (
        <AppText variant="caption" tone="accent" testID={`habit-${item.id}-hint`}>
          {format(t.recoveryHint, { mini: item.miniAction })}
        </AppText>
      ) : null}
    </Card>
  );
}

const useStyles = makeStyles((th) => ({
  row: { flexDirection: "row", alignItems: "center", gap: th.spacing.md },
  mark: {
    width: 28,
    height: 28,
    borderRadius: th.radius.full,
    borderWidth: 2,
    borderColor: th.colors.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  markFull: { backgroundColor: th.colors.accent, borderColor: th.colors.accent },
  markMini: { backgroundColor: th.colors.accentSoft, borderColor: th.colors.accent },
  glyphFull: { ...th.typography.label, color: th.colors.onAccent },
  glyphMini: { ...th.typography.label, color: th.colors.onAccentSoft },
  text: { flex: 1, gap: 2 },
}));
