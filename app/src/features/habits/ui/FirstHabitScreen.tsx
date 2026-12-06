import { useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText } from "../../../shared/ui";
import { useHabitEditorActions } from "../model/useHabitEditorActions";
import { useHabitEditorData } from "../model/useHabitEditorData";
import { FirstHabitContent } from "./FirstHabitContent";

type Props = {
  step: number;
  total: number;
  onDone: () => void;
};

/** Шаг онбординга «Первая привычка»: та же запись, что в редакторе (FR-HAB-01). */
export function FirstHabitScreen({ step, total, onDone }: Props) {
  const styles = useStyles();
  const target = useMemo(() => ({ habitId: null, dayPart: null }), []);
  const data = useHabitEditorData(target);
  const actions = useHabitEditorActions();
  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]} testID="onboarding-habit">
      {data.status === "ready" ? (
        <FirstHabitContent data={data} actions={actions} step={step} total={total} onDone={onDone} />
      ) : (
        <AppText tone="secondary" style={styles.message}>
          {ru.habitEditor.loading}
        </AppText>
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((th) => ({
  root: { flex: 1, backgroundColor: th.colors.background },
  message: { padding: th.spacing.xl },
}));
