import { useRouter } from "expo-router";
import { useCallback, useMemo } from "react";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, EmptyState } from "../../../shared/ui";
import { parseDayPart } from "../model/form";
import { useHabitEditorActions } from "../model/useHabitEditorActions";
import { useHabitEditorData } from "../model/useHabitEditorData";
import { HabitEditorContent } from "./HabitEditorContent";

const t = ru.habitEditor;

type Props = {
  /** null — новая привычка. */
  habitId: string | null;
  /** Часть дня из адреса (?dayPart=evening), если редактор открыт из блока дня. */
  dayPart: string | null;
};

/** Редактор привычки /habit/edit (FR-HAB-01…04): создание, правка, пауза, архив. */
export function HabitEditorScreen({ habitId, dayPart }: Props) {
  const styles = useStyles();
  const router = useRouter();
  const target = useMemo(() => ({ habitId, dayPart: parseDayPart(dayPart) }), [habitId, dayPart]);
  const data = useHabitEditorData(target);
  const actions = useHabitEditorActions();
  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/today");
  }, [router]);

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]} testID="habit-editor">
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.back}
          onPress={close}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          testID="habit-editor-back"
        >
          <AppText style={styles.backGlyph}>{t.backIcon}</AppText>
        </Pressable>
        <AppText accessibilityRole="header" style={styles.title}>
          {habitId === null ? t.titleNew : t.titleEdit}
        </AppText>
        <View style={styles.side} />
      </View>

      {data.status === "loading" ? (
        <AppText tone="secondary" style={styles.message}>
          {t.loading}
        </AppText>
      ) : data.status === "not_found" ? (
        <EmptyState
          title={t.notFound}
          body={t.notFoundBody}
          action={{ label: t.back, onPress: close }}
          testID="habit-not-found"
        />
      ) : data.status === "error" ? (
        <EmptyState title={t.notFound} body={data.message} action={{ label: t.back, onPress: close }} />
      ) : (
        <HabitEditorContent key={habitId ?? "new"} data={data} habitId={habitId} actions={actions} onDone={close} />
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((th) => ({
  root: { flex: 1, backgroundColor: th.colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: th.spacing.lg,
    paddingVertical: th.spacing.sm,
  },
  back: {
    width: th.minTouchTarget,
    height: th.minTouchTarget,
    borderRadius: th.radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { backgroundColor: th.colors.surface },
  backGlyph: { fontSize: 24, lineHeight: 28, color: th.colors.textSecondary },
  side: { width: th.minTouchTarget },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "700", letterSpacing: 0.5, color: th.colors.text },
  message: { paddingHorizontal: th.spacing.xl },
}));
