import { Pressable } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";
import type { TodayTaskItem } from "../model/view";
import { CheckMark } from "./CheckMark";

const t = ru.today.task;

type Props = {
  item: TodayTaskItem;
  onToggle: (item: TodayTaskItem) => void;
  /** Удержание: лист задачи (перенести, вернуть в инбокс, удалить). */
  onOpen: (id: string) => void;
};

/** Карточка задачи, как в v1: текст слева, квадратная отметка справа. */
export function TaskRow({ item, onToggle, onOpen }: Props) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${item.title}. ${item.done ? t.done : t.open}`}
      accessibilityHint={t.hint}
      accessibilityState={{ checked: item.done }}
      onPress={() => onToggle(item)}
      onLongPress={() => onOpen(item.id)}
      testID={`task-${item.id}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <AppText style={[styles.title, item.done && styles.strike]} tone={item.done ? "secondary" : "primary"}>
        {item.title}
      </AppText>
      <CheckMark shape="square" state={item.done ? "full" : "none"} />
    </Pressable>
  );
}

const useStyles = makeStyles((th) => ({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: th.spacing.md,
    padding: th.spacing.lg,
    minHeight: 72,
    borderRadius: th.radius.md,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surfaceRaised,
  },
  pressed: { opacity: 0.8 },
  title: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: "500" },
  strike: { textDecorationLine: "line-through" },
}));
