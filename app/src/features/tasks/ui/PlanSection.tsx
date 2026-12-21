import { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";

import { DAY_PARTS, type DayPart, type LocalDate } from "../../../core/domain";
import { HabitEngine } from "../../../core/engine";
import { monthName } from "../../../shared/i18n/dates";
import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Chip } from "../../../shared/ui";
import { planDays, type PlanDay } from "../model/planDays";

const t = ru.task;

type Props = {
  today: LocalDate;
  plannedDate: LocalDate | null;
  dayPart: DayPart | null;
  /** Выбраны и день, и часть дня: записать. */
  onPlan: (date: LocalDate, dayPart: DayPart) => void;
};

function dayLabel(d: PlanDay): string {
  if (d.kind === "today") return t.today;
  if (d.kind === "tomorrow") return t.tomorrow;
  return format(t.day, { weekday: ru.weekdaysShort[d.weekday], day: d.day });
}

/**
 * FR-TSK-02: не больше двух касаний — день и часть дня. Запись уходит, как
 * только выбрано второе; если часть дня у задачи уже была, хватает дня.
 */
export function PlanSection({ today, plannedDate, dayPart, onPlan }: Props) {
  const styles = useStyles();
  const days = useMemo(() => planDays(today, HabitEngine), [today]);
  const [day, setDay] = useState<LocalDate | null>(
    plannedDate !== null && days.some((d) => d.date === plannedDate) ? plannedDate : null,
  );
  const [part, setPart] = useState<DayPart | null>(dayPart);

  const pickDay = (date: LocalDate) => {
    setDay(date);
    if (part !== null) onPlan(date, part);
  };
  const pickPart = (next: DayPart) => {
    setPart(next);
    if (day !== null) onPlan(day, next);
  };

  const chip = (d: PlanDay) => (
    <Chip
      key={d.date}
      role="radio"
      label={dayLabel(d)}
      accessibilityLabel={format(t.dayLabel, { weekday: ru.weekdays[d.weekday], day: d.day, month: monthName(d.date) })}
      selected={day === d.date}
      onPress={() => pickDay(d.date)}
      testID={`plan-day-${d.kind === "later" ? d.date : d.kind}`}
    />
  );
  const [first, second, ...later] = days;

  return (
    <View style={styles.root}>
      <AppText variant="caption" tone="secondary">
        {t.planHint}
      </AppText>
      <View style={styles.section}>
        <AppText style={styles.label}>{t.when}</AppText>
        <View style={styles.row}>
          {first ? chip(first) : null}
          {second ? chip(second) : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {later.map(chip)}
        </ScrollView>
      </View>
      <View style={styles.section}>
        <AppText style={styles.label}>{t.dayPart}</AppText>
        <View style={styles.wrap}>
          {DAY_PARTS.map((p) => (
            <Chip
              key={p}
              role="radio"
              label={ru.dayParts[p]}
              selected={part === p}
              onPress={() => pickPart(p)}
              testID={`plan-part-${p}`}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  root: { gap: th.spacing.lg },
  section: { gap: th.spacing.sm },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: th.colors.textSecondary,
  },
  row: { flexDirection: "row", gap: th.spacing.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: th.spacing.sm },
}));
