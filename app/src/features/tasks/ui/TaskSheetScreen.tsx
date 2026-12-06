import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, EmptyState } from "../../../shared/ui";
import { useTaskActions } from "../model/useTaskActions";
import { useTaskData } from "../model/useTaskData";
import { TaskSheetContent } from "./TaskSheetContent";

const t = ru.task;
const SCRIM_OPACITY = 0.6;

type Props = {
  taskId: string;
  onClose: () => void;
};

/** Лист задачи снизу экрана, как в v1: затемнение, заголовок, крестик. */
export function TaskSheetScreen({ taskId, onClose }: Props) {
  const styles = useStyles();
  const data = useTaskData(taskId);
  const actions = useTaskActions();
  return (
    <View style={styles.root} testID="task-sheet">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.close}
        onPress={onClose}
        style={[StyleSheet.absoluteFill, styles.scrim]}
        testID="task-sheet-scrim"
      />
      <SafeAreaView edges={["bottom"]} style={styles.sheet}>
        <View style={styles.header}>
          <AppText style={styles.caption}>{t.title}</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.close}
            onPress={onClose}
            hitSlop={8}
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            testID="task-sheet-close"
          >
            <AppText tone="secondary" style={styles.closeGlyph}>
              {t.closeIcon}
            </AppText>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {data.status === "loading" ? (
            <AppText tone="secondary">{t.loading}</AppText>
          ) : data.status === "not_found" ? (
            <EmptyState title={t.notFound} body={t.notFoundBody} testID="task-not-found" />
          ) : (
            <TaskSheetContent
              task={data.task}
              today={data.today}
              overdue={data.overdue}
              actions={actions}
              onDone={onClose}
            />
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  root: { flex: 1, justifyContent: "flex-end" },
  scrim: { backgroundColor: th.colors.scrim, opacity: SCRIM_OPACITY },
  sheet: {
    maxHeight: "85%",
    borderTopLeftRadius: th.radius.xl + 4,
    borderTopRightRadius: th.radius.xl + 4,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: th.colors.border,
    backgroundColor: th.colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: th.spacing.xl,
    paddingRight: th.spacing.sm,
    paddingTop: th.spacing.sm,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 2,
    textTransform: "uppercase",
    color: th.colors.textSecondary,
  },
  close: {
    width: th.minTouchTarget,
    height: th.minTouchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.7 },
  closeGlyph: { fontSize: 20, lineHeight: 24 },
  content: { paddingHorizontal: th.spacing.xl, paddingBottom: th.spacing.xl, paddingTop: th.spacing.sm },
}));
