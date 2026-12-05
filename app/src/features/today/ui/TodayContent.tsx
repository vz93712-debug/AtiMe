import { View } from "react-native";

import type { LocalDate } from "../../../core/domain";
import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Card, EmptyState } from "../../../shared/ui";
import type { TodayActions } from "../model/useTodayActions";
import type { TodayView } from "../model/view";
import { HabitRow } from "./HabitRow";
import { QuickAddTask } from "./QuickAddTask";
import { TaskRow } from "./TaskRow";

const t = ru.today;

type MonthKey = keyof typeof ru.months;

/** «5 декабря» из YYYY-MM-DD: только подстановка, без вычислений с датой. */
export function dateTitle(date: LocalDate): string {
  const month = ru.months[date.slice(5, 7) as MonthKey] ?? "";
  return format(t.date, { day: Number(date.slice(8, 10)), month });
}

type Props = {
  today: LocalDate;
  view: TodayView;
  actions: TodayActions;
};

/** Экран «Сегодня» по готовой модели: состояния пустого дня и «всё сделано». */
export function TodayContent({ today, view, actions }: Props) {
  const styles = useStyles();
  const allDone = view.total > 0 && view.done === view.total;
  return (
    <>
      <View style={styles.header}>
        <AppText variant="title">{t.title}</AppText>
        <AppText tone="secondary">{dateTitle(today)}</AppText>
        {view.total > 0 ? (
          <AppText variant="caption" tone="secondary" testID="today-progress">
            {format(t.progress, { done: view.done, total: view.total })}
          </AppText>
        ) : null}
      </View>

      {view.total === 0 ? <EmptyState title={t.emptyTitle} body={t.emptyBody} testID="today-empty" /> : null}
      {allDone ? (
        <Card testID="today-all-done">
          <AppText variant="heading" tone="success">
            {t.allDoneTitle}
          </AppText>
          <AppText tone="secondary">{t.allDoneBody}</AppText>
        </Card>
      ) : null}

      {view.sections.map((section) => (
        <View key={section.dayPart} style={styles.section}>
          <AppText variant="heading">{ru.dayParts[section.dayPart]}</AppText>
          {section.items.map((item) =>
            item.kind === "habit" ? (
              <HabitRow key={item.id} item={item} onCheck={(i, g) => void actions.checkHabit(i, g)} />
            ) : (
              <TaskRow key={item.id} item={item} onToggle={(i) => void actions.toggleTask(i)} />
            ),
          )}
        </View>
      ))}

      <QuickAddTask onAdd={actions.addTask} />
    </>
  );
}

const useStyles = makeStyles((th) => ({
  header: { gap: th.spacing.xs },
  section: { gap: th.spacing.sm },
}));
