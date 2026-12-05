import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { ThemeProvider, makeStyles, type ColorScheme } from "../../../shared/theme";
import {
  AppText,
  Button,
  Card,
  EmptyState,
  Screen,
  Toast,
  showToast,
} from "../../../shared/ui";

const t = ru.dev.uiKit;

function showUndoToast() {
  showToast({
    message: t.toastDeleted,
    actionLabel: ru.common.undo,
    onAction: () => showToast({ message: t.toastRestored }),
  });
}

function Samples() {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <AppText variant="heading">{t.buttons}</AppText>
      <Button label={t.primary} onPress={showUndoToast} />
      <Button label={t.secondary} onPress={showUndoToast} variant="secondary" />
      <Button label={t.ghost} onPress={showUndoToast} variant="ghost" />
      <Button label={t.danger} onPress={showUndoToast} variant="danger" />
      <Button label={t.disabled} onPress={showUndoToast} disabled />
      <Button label={t.loading} onPress={showUndoToast} loading />

      <AppText variant="heading">{t.text}</AppText>
      <AppText>{t.textPrimary}</AppText>
      <AppText tone="secondary">{t.textSecondary}</AppText>
      <AppText tone="muted">{t.textMuted}</AppText>
      <AppText tone="accent">{t.textAccent}</AppText>
      <AppText tone="danger">{t.textDanger}</AppText>
      <AppText tone="success">{t.textSuccess}</AppText>

      <AppText variant="heading">{t.cards}</AppText>
      <View style={styles.zone}>
        <Card>
          <AppText variant="label">{t.cardTitle}</AppText>
          <AppText variant="caption" tone="secondary">
            {t.cardBody}
          </AppText>
        </Card>
        <Card
          onPress={() => showToast({ message: t.toastPressed })}
          accessibilityLabel={t.cardPressable}
          accessibilityHint={t.cardPressableHint}
        >
          <AppText variant="label">{t.cardPressable}</AppText>
          <AppText variant="caption" tone="muted">
            {t.cardPressableHint}
          </AppText>
        </Card>
      </View>

      <AppText variant="heading">{t.empty}</AppText>
      <View style={styles.zone}>
        <EmptyState
          title={t.emptyTitle}
          body={t.emptyBody}
          action={{ label: t.emptyAction, onPress: showUndoToast }}
        />
      </View>

      <AppText variant="heading">{t.toast}</AppText>
      <Toast message={t.toastStatic} actionLabel={ru.common.undo} onAction={showUndoToast} />
      <Button label={t.showToast} onPress={showUndoToast} variant="secondary" />
    </View>
  );
}

function ThemeSection({ scheme, title }: { scheme: ColorScheme; title: string }) {
  return (
    <ThemeProvider preference={scheme}>
      <SectionFrame title={title} />
    </ThemeProvider>
  );
}

function SectionFrame({ title }: { title: string }) {
  const styles = useStyles();
  return (
    <View style={styles.frame}>
      <AppText variant="title">{title}</AppText>
      <Samples />
    </View>
  );
}

/** Dev-экран R6: все базовые компоненты в светлой и тёмной теме рядом. */
export function UiKitScreen() {
  return (
    <Screen>
      <AppText variant="title">{t.title}</AppText>
      <ThemeSection scheme="light" title={t.lightTheme} />
      <ThemeSection scheme="dark" title={t.darkTheme} />
    </Screen>
  );
}

const useStyles = makeStyles((th) => ({
  frame: {
    backgroundColor: th.colors.background,
    borderColor: th.colors.border,
    borderWidth: 1,
    borderRadius: th.radius.xl,
    padding: th.spacing.lg,
    gap: th.spacing.md,
  },
  section: { gap: th.spacing.md },
  zone: {
    backgroundColor: th.colors.surface,
    borderRadius: th.radius.lg,
    padding: th.spacing.md,
    gap: th.spacing.md,
  },
}));
