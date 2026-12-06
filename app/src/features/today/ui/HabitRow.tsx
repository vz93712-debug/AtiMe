import { Pressable, View } from "react-native";

import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";
import type { CheckGesture, TodayHabitItem } from "../model/view";
import { CheckMark } from "./CheckMark";

const t = ru.today.habit;
const MINI_ACTION = "mini";

type Props = {
  item: TodayHabitItem;
  /** false — день только для просмотра (FR-HAB-06) */
  editable: boolean;
  onCheck: (item: TodayHabitItem, gesture: CheckGesture) => void;
};

function statusText(item: TodayHabitItem): string {
  if (item.check === "full") return t.checkedFull;
  if (item.check === "mini") return t.checkedMini;
  return t.notChecked;
}

/**
 * Привычка-«таблетка», как рутина в v1 (FR-HAB-05): тап — полная отметка,
 * удержание и действие TalkBack — двухминутная, повторный тап снимает.
 */
export function HabitRow({ item, editable, onCheck }: Props) {
  const styles = useStyles();
  const checked = item.check !== null;
  const progress = item.weekProgress ? format(t.weekProgress, item.weekProgress) : null;
  const streak = item.streak > 0 ? format(t.streak, { n: item.streak }) : null;
  const label = [item.action, statusText(item), item.anchor && format(t.anchor, { anchor: item.anchor }), streak, progress]
    .filter(Boolean)
    .join(". ");

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityHint={editable ? (checked ? t.hintChecked : t.hint) : ru.today.readOnly}
      accessibilityState={{ checked: item.check === "mini" ? "mixed" : checked, disabled: !editable }}
      accessibilityActions={editable ? [{ name: MINI_ACTION, label: t.miniAction }] : []}
      onAccessibilityAction={(event) => {
        if (editable && event.nativeEvent.actionName === MINI_ACTION) onCheck(item, "long_press");
      }}
      disabled={!editable}
      onPress={() => onCheck(item, "tap")}
      onLongPress={() => onCheck(item, "long_press")}
      testID={`habit-${item.id}`}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      <View style={styles.content}>
        {item.anchor ? (
          <View style={styles.meta}>
            <AppText variant="caption" tone="secondary">
              {t.repeatIcon}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.flex}>
              {format(t.anchor, { anchor: item.anchor })}
            </AppText>
          </View>
        ) : null}
        <View style={styles.meta}>
          {item.anchor ? null : (
            <AppText variant="caption" tone="secondary">
              {t.repeatIcon}
            </AppText>
          )}
          <AppText style={[styles.title, styles.flex]} tone={checked ? "secondary" : "primary"}>
            {item.action}
          </AppText>
        </View>
        {streak ? (
          <View style={styles.meta}>
            <AppText variant="caption">{t.streakIcon}</AppText>
            <AppText variant="caption" tone="accent" style={styles.bold}>
              {streak}
            </AppText>
          </View>
        ) : null}
        {progress ? (
          <AppText variant="caption" tone="secondary">
            {progress}
          </AppText>
        ) : null}
        {item.check === "mini" ? (
          <AppText variant="caption" tone="success">
            {t.checkedMini}
          </AppText>
        ) : null}
        {item.recoveryHint && editable ? (
          <AppText variant="caption" tone="accent" testID={`habit-${item.id}-hint`}>
            {format(t.recoveryHint, { mini: item.miniAction })}
          </AppText>
        ) : null}
      </View>
      <CheckMark shape="circle" state={item.check ?? "none"} disabled={!editable} />
    </Pressable>
  );
}

const useStyles = makeStyles((th) => ({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: th.spacing.md,
    paddingVertical: th.spacing.md,
    paddingHorizontal: th.spacing.lg,
    minHeight: 64,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.background,
  },
  pressed: { opacity: 0.8 },
  content: { flex: 1, gap: 4 },
  meta: { flexDirection: "row", alignItems: "center", gap: th.spacing.sm },
  flex: { flex: 1 },
  title: { fontSize: 15, lineHeight: 20, fontWeight: "500" },
  bold: { fontWeight: "700" },
}));
