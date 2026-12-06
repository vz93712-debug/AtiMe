import { Pressable, View } from "react-native";

import { ISO_WEEKDAYS, WEEKLY_COUNT_MAX, WEEKLY_COUNT_MIN } from "../../../core/domain";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";
import { SCHEDULE_KINDS, stepCount, toggleDay, type HabitForm, type ScheduleKind } from "../model/form";
import { Chip } from "./Chip";

const t = ru.habitEditor.schedule;

const KIND_LABEL: Record<ScheduleKind, string> = {
  daily: t.daily,
  weekdays: t.weekdays,
  weekly_count: t.weeklyCount,
};

type Value = Pick<HabitForm, "scheduleKind" | "days" | "count">;

type Props = {
  value: Value;
  onChange: (patch: Partial<Value>) => void;
  /** Не выбраны дни недели: их чипы с красным контуром. */
  invalid?: boolean;
};

const dayKey = (day: number) => String(day) as keyof typeof ru.weekdays;
const countKey = (count: number) => String(count) as keyof typeof t.count;

/** FR-HAB-03: каждый день, выбранные дни недели или N раз в неделю. */
export function ScheduleField({ value, onChange, invalid = false }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.root}>
      <View style={styles.wrap}>
        {SCHEDULE_KINDS.map((kind) => (
          <Chip
            key={kind}
            role="radio"
            label={KIND_LABEL[kind]}
            selected={value.scheduleKind === kind}
            onPress={() => onChange({ scheduleKind: kind })}
            testID={`schedule-${kind}`}
          />
        ))}
      </View>

      {value.scheduleKind === "weekdays" ? (
        <View style={styles.days}>
          {ISO_WEEKDAYS.map((day) => (
            <Chip
              key={day}
              cell
              role="checkbox"
              label={ru.weekdaysShort[dayKey(day)]}
              accessibilityLabel={ru.weekdays[dayKey(day)]}
              selected={value.days.includes(day)}
              invalid={invalid}
              onPress={() => onChange({ days: toggleDay(value.days, day) })}
              testID={`day-${day}`}
            />
          ))}
        </View>
      ) : null}

      {value.scheduleKind === "weekly_count" ? (
        <View style={styles.stepper}>
          <StepButton
            label={t.less}
            glyph={t.lessIcon}
            disabled={value.count <= WEEKLY_COUNT_MIN}
            onPress={() => onChange({ count: stepCount(value.count, -1) })}
          />
          <AppText variant="label" style={styles.count} accessibilityLiveRegion="polite" testID="weekly-count">
            {t.count[countKey(value.count)]}
          </AppText>
          <StepButton
            label={t.more}
            glyph={t.moreIcon}
            disabled={value.count >= WEEKLY_COUNT_MAX}
            onPress={() => onChange({ count: stepCount(value.count, 1) })}
          />
        </View>
      ) : null}
    </View>
  );
}

type StepProps = { label: string; glyph: string; disabled: boolean; onPress: () => void };

function StepButton({ label, glyph, disabled, onPress }: StepProps) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.step, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <AppText style={styles.stepGlyph}>{glyph}</AppText>
    </Pressable>
  );
}

const useStyles = makeStyles((th) => ({
  root: { gap: th.spacing.md },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: th.spacing.sm },
  days: { flexDirection: "row", gap: th.spacing.xs },
  stepper: { flexDirection: "row", alignItems: "center", gap: th.spacing.lg },
  count: { flex: 1, textAlign: "center" },
  step: {
    width: th.minTouchTarget,
    height: th.minTouchTarget,
    borderRadius: th.radius.full,
    borderWidth: 1,
    borderColor: th.colors.outline,
    backgroundColor: th.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  stepGlyph: { fontSize: 22, lineHeight: 26, fontWeight: "600", color: th.colors.text },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.4 },
}));
