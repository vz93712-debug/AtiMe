import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Button } from "../../../shared/ui";
import type { HabitLiveState } from "../model/useHabitEditorData";

const t = ru.habitEditor.state;

type Props = {
  live: HabitLiveState;
  onPause: () => void;
  onResume: () => void;
  onArchive: () => void;
  onUnarchive: () => void;
};

/** FR-HAB-04: пауза не считается пропуском, архив сохраняет историю. */
export function HabitStateSection({ live, onPause, onResume, onArchive, onUnarchive }: Props) {
  const styles = useStyles();
  if (live.archived) {
    return (
      <View style={styles.card}>
        <AppText tone="secondary">{t.archived}</AppText>
        <Button label={t.unarchive} onPress={onUnarchive} variant="secondary" />
      </View>
    );
  }
  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <AppText tone="secondary">{live.paused ? t.paused : t.pauseHint}</AppText>
        {live.paused ? (
          <Button label={t.resume} onPress={onResume} variant="secondary" testID="habit-resume" />
        ) : (
          <Button label={t.pause} onPress={onPause} variant="secondary" testID="habit-pause" />
        )}
      </View>
      <View style={styles.card}>
        <AppText tone="secondary">{t.archiveHint}</AppText>
        <Button label={t.archive} onPress={onArchive} variant="ghost" testID="habit-archive" />
      </View>
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  root: { gap: th.spacing.md },
  card: {
    gap: th.spacing.md,
    padding: th.spacing.lg,
    borderRadius: th.radius.lg,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surface,
  },
}));
