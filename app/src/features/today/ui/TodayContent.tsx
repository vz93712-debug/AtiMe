import { Pressable, View } from "react-native";

import type { LocalDate } from "../../../core/domain";
import { dayMonth } from "../../../shared/i18n/dates";
import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, QuickAdd } from "../../../shared/ui";
import type { TodayActions } from "../model/useTodayActions";
import type { TodayReady } from "../model/useTodayData";
import { DateRibbon } from "./DateRibbon";
import { DayBlock } from "./DayBlock";

const t = ru.today;

type Props = {
  data: Omit<TodayReady, "status">;
  actions: TodayActions;
  onSelectDate: (date: LocalDate) => void;
  /** Открыть редактор новой привычки. */
  onAddHabit: () => void;
  /** Открыть лист задачи. */
  onOpenTask: (id: string) => void;
};

/** Экран дня в раскладке v1: шапка, лента дат, блоки частей дня, быстрая задача. */
export function TodayContent({ data, actions, onSelectDate, onAddHabit, onOpenTask }: Props) {
  const styles = useStyles();
  const { view } = data;
  const allDone = view.total > 0 && view.done === view.total;
  const counts = { done: view.done, total: view.total };
  return (
    <>
      <View style={styles.header}>
        <View style={[styles.side, styles.start]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.addHabit}
            onPress={onAddHabit}
            style={({ pressed }) => [styles.add, pressed && styles.pressed]}
            testID="today-add-habit"
          >
            <AppText style={styles.addGlyph}>{t.addHabitIcon}</AppText>
          </Pressable>
        </View>
        <AppText accessibilityRole="header" style={styles.title}>
          {data.date === data.today ? t.title : dayMonth(data.date)}
        </AppText>
        <View style={styles.side}>
          {view.total > 0 ? (
            <View style={styles.progress} accessible accessibilityLabel={format(t.progressLabel, counts)} testID="today-progress">
              <AppText variant="caption" tone="secondary" style={styles.bold}>
                {format(t.progress, counts)}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>

      <DateRibbon days={data.ribbon} selected={data.date} onSelect={onSelectDate} />

      {data.editable ? null : (
        <AppText variant="caption" tone="secondary" testID="today-read-only">
          {t.readOnly}
        </AppText>
      )}
      {allDone && data.date === data.today ? (
        <View style={styles.allDone} testID="today-all-done">
          <AppText variant="label" tone="success">
            {t.allDoneTitle}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {t.allDoneBody}
          </AppText>
        </View>
      ) : null}

      {view.sections.map((section) => (
        <DayBlock
          key={section.dayPart}
          section={section}
          editable={data.editable}
          onCheck={(item, gesture) => void actions.checkHabit(item, gesture)}
          onToggleTask={(item) => void actions.toggleTask(item)}
          onOpenTask={onOpenTask}
        />
      ))}

      <QuickAdd
        label={t.quickAdd.label}
        placeholder={t.quickAdd.placeholder}
        submitLabel={t.quickAdd.submit}
        onAdd={actions.addTask}
      />
    </>
  );
}

const useStyles = makeStyles((th) => ({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  side: { width: 64, alignItems: "flex-end" },
  start: { alignItems: "flex-start" },
  add: {
    width: th.minTouchTarget,
    height: th.minTouchTarget,
    borderRadius: th.radius.full,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.85 },
  addGlyph: { fontSize: 24, lineHeight: 28, fontWeight: "500", color: th.colors.accent },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "700", letterSpacing: 0.5, color: th.colors.text },
  progress: {
    minWidth: 44,
    height: 36,
    paddingHorizontal: th.spacing.md,
    borderRadius: th.radius.full,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  bold: { fontWeight: "700" },
  allDone: {
    gap: th.spacing.xs,
    padding: th.spacing.lg,
    borderRadius: th.radius.lg,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surfaceRaised,
  },
}));
