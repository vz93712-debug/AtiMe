import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, EmptyState, Screen } from "../../../shared/ui";
import { useHabitsList, type HabitListItem } from "../model/useHabitsList";
import { FormSection } from "./FormSection";

const t = ru.habitsTab;

/** Вкладка «Привычки»: все привычки по частям дня и архив; тап открывает редактор. */
export function HabitsListScreen() {
  const styles = useStyles();
  const router = useRouter();
  const list = useHabitsList();
  const add = () => router.push("/habit/edit");
  const open = (id: string) => router.push({ pathname: "/habit/edit", params: { id } });

  return (
    <Screen edges={["top"]} testID="habits-screen">
      <View style={styles.header}>
        <AppText accessibilityRole="header" style={styles.title}>
          {t.title}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.add}
          onPress={add}
          style={({ pressed }) => [styles.add, pressed && styles.pressed]}
          testID="habits-add"
        >
          <AppText style={styles.addGlyph}>{t.addIcon}</AppText>
        </Pressable>
      </View>

      {list === null ? (
        <AppText tone="secondary">{t.loading}</AppText>
      ) : list.total === 0 ? (
        <EmptyState title={t.emptyTitle} body={t.emptyBody} action={{ label: t.add, onPress: add }} testID="habits-empty" />
      ) : (
        <>
          {list.sections.map((section) => (
            <FormSection key={section.dayPart} title={ru.dayParts[section.dayPart]} testID={`habits-${section.dayPart}`}>
              {section.habits.map((habit) => (
                <HabitCard key={habit.id} habit={habit} onOpen={open} />
              ))}
            </FormSection>
          ))}
          {list.archived.length > 0 ? (
            <FormSection title={t.archived} testID="habits-archived">
              {list.archived.map((habit) => (
                <HabitCard key={habit.id} habit={habit} onOpen={open} muted />
              ))}
            </FormSection>
          ) : null}
        </>
      )}
    </Screen>
  );
}

type CardProps = { habit: HabitListItem; onOpen: (id: string) => void; muted?: boolean };

function HabitCard({ habit, onOpen, muted = false }: CardProps) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={habit.action}
      accessibilityHint={t.editHint}
      onPress={() => onOpen(habit.id)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      testID={`habit-card-${habit.id}`}
    >
      <AppText style={styles.action} tone={muted ? "secondary" : "primary"}>
        {habit.action}
      </AppText>
      <AppText variant="caption" tone="secondary">
        {format(t.mini, { mini: habit.miniAction })}
      </AppText>
    </Pressable>
  );
}

const useStyles = makeStyles((th) => ({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "700", letterSpacing: 0.5, color: th.colors.text },
  add: {
    width: th.minTouchTarget,
    height: th.minTouchTarget,
    borderRadius: th.radius.full,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.85 },
  addGlyph: { fontSize: 24, lineHeight: 28, fontWeight: "500", color: th.colors.accent },
  card: {
    gap: th.spacing.xs,
    padding: th.spacing.lg,
    minHeight: 72,
    borderRadius: th.radius.md,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surfaceRaised,
    justifyContent: "center",
  },
  action: { fontSize: 15, lineHeight: 20, fontWeight: "500" },
}));
