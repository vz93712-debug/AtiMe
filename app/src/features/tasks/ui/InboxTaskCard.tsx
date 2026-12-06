import { Pressable, View } from "react-native";

import { dayMonth } from "../../../shared/i18n/dates";
import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";
import type { InboxItem } from "../model/inbox";

const t = ru.inbox;

type Props = {
  item: InboxItem;
  onOpen: (id: string) => void;
  onComplete: (id: string) => void;
};

/** Карточка задачи в духе v1: текст слева, квадратная отметка справа. Тап по тексту открывает лист задачи. */
export function InboxTaskCard({ item, onOpen, onComplete }: Props) {
  const styles = useStyles();
  const since = item.plannedDate === null ? null : format(t.overdueSince, { date: dayMonth(item.plannedDate) });
  return (
    <View style={styles.card} testID={`inbox-task-${item.id}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={since === null ? item.title : `${item.title}. ${since}`}
        accessibilityHint={t.openHint}
        onPress={() => onOpen(item.id)}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
        testID={`inbox-open-${item.id}`}
      >
        <AppText style={styles.title}>{item.title}</AppText>
        {since === null ? null : (
          <AppText variant="caption" tone="danger">
            {since}
          </AppText>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={ru.task.complete}
        accessibilityState={{ checked: false }}
        onPress={() => onComplete(item.id)}
        hitSlop={8}
        style={({ pressed }) => [styles.check, pressed && styles.pressed]}
        testID={`inbox-complete-${item.id}`}
      >
        <View style={styles.box} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  card: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 72,
    paddingRight: th.spacing.sm,
    borderRadius: th.radius.md,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surfaceRaised,
  },
  body: { flex: 1, gap: th.spacing.xs, padding: th.spacing.lg },
  pressed: { opacity: 0.8 },
  title: { fontSize: 15, lineHeight: 20, fontWeight: "500" },
  check: {
    width: th.minTouchTarget,
    height: th.minTouchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: th.radius.sm - 2,
    borderWidth: 2,
    borderColor: th.colors.outline,
  },
}));
