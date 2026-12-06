import { Pressable, View } from "react-native";

import type { LocalDate } from "../../../core/domain";
import { monthName } from "../../../shared/i18n/dates";
import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";
import type { RibbonDay } from "../model/ribbon";

type Props = {
  days: RibbonDay[];
  selected: LocalDate;
  onSelect: (date: LocalDate) => void;
};

/** Лента из пяти дней, как в v1: выбранный день залит акцентом. */
export function DateRibbon({ days, selected, onSelect }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {days.map((d) => {
        const active = d.date === selected;
        const name = format(ru.today.ribbonDay, {
          weekday: d.isToday ? ru.today.ribbonToday : ru.weekdays[d.weekday],
          day: d.day,
          month: monthName(d.date),
        });
        return (
          <Pressable
            key={d.date}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityHint={ru.today.ribbonHint}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(d.date)}
            testID={`ribbon-${d.date}`}
            style={({ pressed }) => [
              styles.item,
              active ? styles.active : styles.idle,
              d.isToday && !active && styles.today,
              pressed && styles.pressed,
            ]}
          >
            <AppText style={[styles.weekday, active && styles.onActive]}>{ru.weekdaysShort[d.weekday]}</AppText>
            <AppText style={[styles.number, active && styles.onActive]}>{d.day}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: "row", justifyContent: "space-between" },
  item: {
    width: "18%",
    aspectRatio: 0.8,
    minHeight: t.minTouchTarget,
    borderRadius: t.radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  idle: { backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.border, borderWidth: 1 },
  active: { backgroundColor: t.colors.accent },
  today: { borderColor: t.colors.accent },
  pressed: { opacity: 0.8 },
  weekday: { fontSize: 11, lineHeight: 14, fontWeight: "700", letterSpacing: 1, color: t.colors.textSecondary },
  number: { fontSize: 22, lineHeight: 28, fontWeight: "700", color: t.colors.text },
  onActive: { color: t.colors.onAccent },
}));
