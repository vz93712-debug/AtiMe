import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Card } from "../../../shared/ui";
import type { TodayTaskItem } from "../model/view";

const t = ru.today.task;

type Props = {
  item: TodayTaskItem;
  onToggle: (item: TodayTaskItem) => void;
};

/** Задача, запланированная на сегодня: тап отмечает или снимает выполнение. */
export function TaskRow({ item, onToggle }: Props) {
  const styles = useStyles();
  return (
    <Card
      accessibilityRole="checkbox"
      accessibilityLabel={`${item.title}. ${item.done ? t.done : t.open}`}
      accessibilityHint={t.hint}
      accessibilityState={{ checked: item.done }}
      onPress={() => onToggle(item)}
      testID={`task-${item.id}`}
    >
      <View style={styles.row}>
        <View style={[styles.box, item.done && styles.boxDone]}>
          {item.done ? <AppText style={styles.glyph}>{ru.today.habit.checkGlyph}</AppText> : null}
        </View>
        <AppText style={[styles.title, item.done && styles.done]} tone={item.done ? "secondary" : "primary"}>
          {item.title}
        </AppText>
      </View>
    </Card>
  );
}

const useStyles = makeStyles((th) => ({
  row: { flexDirection: "row", alignItems: "center", gap: th.spacing.md },
  box: {
    width: 24,
    height: 24,
    borderRadius: th.radius.sm,
    borderWidth: 2,
    borderColor: th.colors.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  boxDone: { backgroundColor: th.colors.accent, borderColor: th.colors.accent },
  glyph: { ...th.typography.caption, color: th.colors.onAccent },
  title: { flex: 1 },
  done: { textDecorationLine: "line-through" },
}));
