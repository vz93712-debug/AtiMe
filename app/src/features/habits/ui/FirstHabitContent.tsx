import { useState } from "react";
import { KeyboardAvoidingView, ScrollView, View } from "react-native";

import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Button, StepHeader, TextField } from "../../../shared/ui";
import { formulaParts, missingFields, type HabitForm, type HabitFormField } from "../model/form";
import type { HabitEditorActions } from "../model/useHabitEditorActions";
import type { HabitEditorData } from "../model/useHabitEditorData";
import { DayPartField } from "./DayPartField";
import { FormSection } from "./FormSection";
import { IdentityField } from "./IdentityField";
import { ScheduleField } from "./ScheduleField";
import { useScrollToField } from "./useScrollToField";

const t = ru.onboarding.habit;
const e = ru.habitEditor;
const TEXT_MAX = 80;

type Props = {
  data: Extract<HabitEditorData, { status: "ready" }>;
  actions: HabitEditorActions;
  step: number;
  total: number;
  /** Привычка создана: следующий шаг. */
  onDone: () => void;
};

/** Онбординг, первая привычка (FR-ONB-02): формула «После… я…» собирается вживую. */
export function FirstHabitContent({ data, actions, step, total, onDone }: Props) {
  const styles = useStyles();
  const [form, setForm] = useState<HabitForm>(data.initial);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const { scrollRef, remember, show } = useScrollToField();
  // Идентичность из первого шага уже выбрана; поле нужно, только если их несколько
  const askIdentity = data.initial.identityId === null;
  const missing = submitted ? missingFields(form) : [];
  const error = (field: HabitFormField) => (missing.includes(field) ? e.errors[field] : undefined);
  const change = (patch: Partial<HabitForm>) => setForm((prev) => ({ ...prev, ...patch }));
  const parts = formulaParts(form);

  const next = async () => {
    setSubmitted(true);
    const [first] = missingFields(form);
    if (first !== undefined) {
      show(first);
      return;
    }
    if (busy) return;
    setBusy(true);
    const ok = await actions.save(null, form);
    setBusy(false);
    if (ok) onDone();
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior="padding">
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <StepHeader step={step} total={total} />
        <View style={styles.intro}>
          <AppText variant="title">{t.title}</AppText>
          <AppText tone="secondary">{t.body}</AppText>
        </View>

        <View style={styles.formula} testID="habit-formula">
          <AppText variant="caption" tone="secondary" style={styles.formulaLabel}>
            {t.formulaLabel}
          </AppText>
          <AppText variant="heading" accessibilityLiveRegion="polite" testID="habit-phrase">
            {format(t.phrase, { anchor: parts.anchor ?? t.gap, action: parts.action ?? t.gap })}
          </AppText>
        </View>

        <FormSection title={t.anchorLabel}>
          <TextField
            hideLabel
            label={t.anchorLabel}
            placeholder={t.anchorPlaceholder}
            hint={t.anchorHint}
            value={form.anchor}
            onChangeText={(anchor) => change({ anchor })}
            maxLength={TEXT_MAX}
            testID="habit-anchor"
          />
        </FormSection>

        <FormSection title={t.actionLabel} onLayoutY={(y) => remember("action", y)}>
          <TextField
            hideLabel
            label={t.actionLabel}
            placeholder={t.actionPlaceholder}
            value={form.action}
            onChangeText={(action) => change({ action })}
            maxLength={TEXT_MAX}
            error={error("action")}
            testID="habit-action"
          />
        </FormSection>

        <FormSection title={e.mini.label} onLayoutY={(y) => remember("miniAction", y)}>
          <TextField
            hideLabel
            label={e.mini.label}
            placeholder={e.mini.placeholder}
            hint={e.mini.hint}
            value={form.miniAction}
            onChangeText={(miniAction) => change({ miniAction })}
            maxLength={TEXT_MAX}
            error={error("miniAction")}
            testID="habit-mini"
          />
        </FormSection>

        <FormSection title={e.dayPart.label} error={error("dayPart")} onLayoutY={(y) => remember("dayPart", y)}>
          <DayPartField value={form.dayPart} onChange={(dayPart) => change({ dayPart })} />
        </FormSection>

        <FormSection title={e.schedule.label} error={error("days")} onLayoutY={(y) => remember("days", y)}>
          <ScheduleField value={form} onChange={change} />
        </FormSection>

        {askIdentity ? (
          <FormSection
            title={e.identity.label}
            error={error("identityId")}
            onLayoutY={(y) => remember("identityId", y)}
          >
            <IdentityField
              identities={data.identities}
              selected={form.identityId}
              onSelect={(identityId) => change({ identityId })}
              onAdd={actions.addIdentity}
            />
          </FormSection>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button label={ru.onboarding.next} onPress={() => void next()} loading={busy} testID="onboarding-next" />
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((th) => ({
  fill: { flex: 1 },
  content: { padding: th.spacing.xl, gap: th.spacing.xl },
  intro: { gap: th.spacing.sm },
  formula: {
    gap: th.spacing.sm,
    padding: th.spacing.lg,
    borderRadius: th.radius.lg,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surface,
  },
  formulaLabel: { textTransform: "uppercase", letterSpacing: 1.5, fontWeight: "700" },
  footer: {
    paddingHorizontal: th.spacing.xl,
    paddingTop: th.spacing.md,
    paddingBottom: th.spacing.lg,
    borderTopWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.background,
  },
}));
