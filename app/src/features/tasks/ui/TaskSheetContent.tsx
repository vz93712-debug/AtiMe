import { View } from "react-native";

import type { DayPart, LocalDate } from "../../../core/domain";
import { dayMonth } from "../../../shared/i18n/dates";
import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Button } from "../../../shared/ui";
import type { TaskSnapshot } from "../model/inbox";
import type { TaskActions } from "../model/useTaskActions";
import { PlanSection } from "./PlanSection";

const t = ru.task;

type Props = {
  task: TaskSnapshot;
  today: LocalDate;
  /** Запланирована на прошедший день (решает движок). */
  overdue: boolean;
  actions: TaskActions;
  /** Действие выполнено: закрыть лист. */
  onDone: () => void;
};

function statusLine(task: TaskSnapshot, overdue: boolean): string {
  if (task.status === "done") return t.statusDone;
  if (task.status === "cancelled") return t.statusCancelled;
  if (task.plannedDate === null) return t.inInbox;
  if (overdue) return format(t.overdueOn, { date: dayMonth(task.plannedDate) });
  const part = ru.dayParts[task.dayPart ?? "anytime"].toLowerCase();
  return format(t.plannedOn, { date: dayMonth(task.plannedDate), dayPart: part });
}

/** Лист задачи: запланировать (FR-TSK-02), выполнить, отменить или удалить (FR-TSK-04). */
export function TaskSheetContent({ task, today, overdue, actions, onDone }: Props) {
  const styles = useStyles();
  const open = task.status === "open";
  // Лист закрывается сразу: итог и «Отменить» покажет тост
  const run = (action: (id: string) => Promise<boolean>) => {
    onDone();
    void action(task.id);
  };
  const plan = (date: LocalDate, dayPart: DayPart) => {
    onDone();
    void actions.plan(task.id, date, dayPart);
  };

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <AppText variant="heading">{task.title}</AppText>
        <AppText variant="caption" tone="secondary" testID="task-status">
          {statusLine(task, overdue)}
        </AppText>
      </View>

      {open ? (
        <PlanSection today={today} plannedDate={task.plannedDate} dayPart={task.dayPart} onPlan={plan} />
      ) : null}

      <View style={styles.actions}>
        {open ? (
          <Button label={t.complete} onPress={() => run(actions.complete)} testID="task-complete" />
        ) : (
          <Button label={t.reopen} onPress={() => run(actions.reopen)} variant="secondary" testID="task-reopen" />
        )}
        {open && task.plannedDate !== null ? (
          <Button label={t.toInbox} onPress={() => run(actions.toInbox)} variant="secondary" testID="task-to-inbox" />
        ) : null}
        {open ? (
          <Button label={t.cancel} onPress={() => run(actions.cancel)} variant="ghost" testID="task-cancel" />
        ) : null}
        <Button label={t.remove} onPress={() => run(actions.remove)} variant="danger" testID="task-remove" />
      </View>
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  root: { gap: th.spacing.xl },
  head: { gap: th.spacing.xs },
  actions: { gap: th.spacing.sm },
}));
