import { View } from "react-native";

import { DAY_PARTS, type DayPart } from "../../../core/domain";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { Chip } from "../../../shared/ui";

type Props = {
  value: DayPart | null;
  onChange: (dayPart: DayPart) => void;
  /** Часть дня не выбрана при сохранении: чипы с красным контуром, как поля с ошибкой. */
  invalid?: boolean;
};

/** Часть дня привычки: утро, день, вечер или в любое время. */
export function DayPartField({ value, onChange, invalid = false }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      {DAY_PARTS.map((part) => (
        <Chip
          key={part}
          role="radio"
          label={ru.dayParts[part]}
          selected={value === part}
          invalid={invalid}
          onPress={() => onChange(part)}
          testID={`day-part-${part}`}
        />
      ))}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: t.spacing.sm },
}));
