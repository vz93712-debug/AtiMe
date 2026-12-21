import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";
import type { CheckGesture, TodayHabitItem, TodaySection, TodayTaskItem } from "../model/view";
import { HabitRow } from "./HabitRow";
import { TaskRow } from "./TaskRow";

type Props = {
  section: TodaySection;
  editable: boolean;
  onCheck: (item: TodayHabitItem, gesture: CheckGesture) => void;
  onToggleTask: (item: TodayTaskItem) => void;
  onOpenTask: (id: string) => void;
};

/** Блок части дня, как в v1: заголовок с линией, задачи, ниже блок привычек. */
export function DayBlock({ section, editable, onCheck, onToggleTask, onOpenTask }: Props) {
  const styles = useStyles();
  const empty = section.tasks.length === 0 && section.habits.length === 0;
  return (
    <View style={styles.block} testID={`block-${section.dayPart}`}>
      <View style={styles.header}>
        <AppText accessibilityRole="header" style={styles.title}>
          {ru.dayParts[section.dayPart]}
        </AppText>
        <View style={styles.line} />
      </View>
      {empty ? (
        <View style={styles.empty}>
          <AppText variant="caption" tone="secondary">
            {ru.today.blockEmpty}
          </AppText>
        </View>
      ) : null}
      {section.tasks.map((task) => (
        <TaskRow key={task.id} item={task} onToggle={onToggleTask} onOpen={onOpenTask} />
      ))}
      {section.habits.length > 0 ? (
        <View style={styles.habits}>
          <AppText style={styles.habitsTitle}>{ru.today.habitsBlock}</AppText>
          {section.habits.map((habit) => (
            <HabitRow key={habit.id} item={habit} editable={editable} onCheck={onCheck} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  block: { gap: t.spacing.md, marginBottom: t.spacing.lg },
  header: { flexDirection: "row", alignItems: "center", gap: t.spacing.lg },
  title: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: t.colors.text,
  },
  line: { flex: 1, height: 1, backgroundColor: t.colors.border },
  empty: {
    padding: t.spacing.xl - 4,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: t.colors.border,
    alignItems: "center",
  },
  habits: {
    gap: t.spacing.sm,
    padding: t.spacing.lg,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  habitsTitle: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: t.colors.textSecondary,
    marginBottom: t.spacing.xs,
  },
}));
