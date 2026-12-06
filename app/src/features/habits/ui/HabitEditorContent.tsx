import { useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, View, type ScrollViewInstance } from "react-native";

import { DAY_PARTS } from "../../../core/domain";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { Button, TextField } from "../../../shared/ui";
import { missingFields, type HabitForm, type HabitFormField } from "../model/form";
import type { HabitEditorActions } from "../model/useHabitEditorActions";
import type { HabitEditorData } from "../model/useHabitEditorData";
import { Chip } from "./Chip";
import { FormSection } from "./FormSection";
import { HabitStateSection } from "./HabitStateSection";
import { IdentityField } from "./IdentityField";
import { ScheduleField } from "./ScheduleField";

const t = ru.habitEditor;
const TEXT_MAX = 80;
const SCROLL_MARGIN = 16;

type Props = {
  data: Extract<HabitEditorData, { status: "ready" }>;
  /** null — создание. */
  habitId: string | null;
  actions: HabitEditorActions;
  /** Привычка сохранена или убрана в архив: закрыть редактор. */
  onDone: () => void;
};

/** Форма привычки в раскладке v1: крупное действие, секции, кнопка внизу. */
export function HabitEditorContent({ data, habitId, actions, onDone }: Props) {
  const styles = useStyles();
  const [form, setForm] = useState<HabitForm>(data.initial);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  // Где в форме стоит секция каждого обязательного поля (onLayout).
  const positions = useRef<Partial<Record<HabitFormField, number>>>({});
  const remember = (field: HabitFormField, y: number) => {
    positions.current[field] = y;
  };
  const missing = submitted ? missingFields(form) : [];
  const error = (field: HabitFormField) => (missing.includes(field) ? t.errors[field] : undefined);
  const change = (patch: Partial<HabitForm>) => setForm((prev) => ({ ...prev, ...patch }));

  const save = async () => {
    setSubmitted(true);
    const [first] = missingFields(form);
    if (first !== undefined) {
      // Первая ошибка может быть выше экрана: показываем её
      const y = positions.current[first];
      if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - SCROLL_MARGIN), animated: true });
      return;
    }
    if (busy) return;
    setBusy(true);
    const ok = await actions.save(habitId, form);
    setBusy(false);
    if (ok) onDone();
  };

  const archive = async () => {
    if (habitId !== null && (await actions.archive(habitId))) onDone();
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior="padding">
      <ScrollView ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <FormSection title={t.action.label} onLayoutY={(y) => remember("action", y)}>
          <TextField
            size="large"
            hideLabel
            multiline
            label={t.action.label}
            placeholder={t.action.placeholder}
            value={form.action}
            onChangeText={(action) => change({ action })}
            maxLength={TEXT_MAX}
            autoFocus={habitId === null}
            error={error("action")}
            testID="habit-action"
          />
        </FormSection>

        <FormSection title={t.mini.label} onLayoutY={(y) => remember("miniAction", y)}>
          <TextField
            hideLabel
            label={t.mini.label}
            placeholder={t.mini.placeholder}
            hint={t.mini.hint}
            value={form.miniAction}
            onChangeText={(miniAction) => change({ miniAction })}
            maxLength={TEXT_MAX}
            error={error("miniAction")}
            testID="habit-mini"
          />
        </FormSection>

        <FormSection title={t.anchor.label}>
          <TextField
            hideLabel
            label={t.anchor.label}
            placeholder={t.anchor.placeholder}
            hint={t.anchor.hint}
            value={form.anchor}
            onChangeText={(anchor) => change({ anchor })}
            maxLength={TEXT_MAX}
            testID="habit-anchor"
          />
        </FormSection>

        <FormSection title={t.dayPart.label} error={error("dayPart")} onLayoutY={(y) => remember("dayPart", y)}>
          <View style={styles.wrap}>
            {DAY_PARTS.map((part) => (
              <Chip
                key={part}
                role="radio"
                label={ru.dayParts[part]}
                selected={form.dayPart === part}
                onPress={() => change({ dayPart: part })}
                testID={`day-part-${part}`}
              />
            ))}
          </View>
        </FormSection>

        <FormSection title={t.schedule.label} error={error("days")} onLayoutY={(y) => remember("days", y)}>
          <ScheduleField value={form} onChange={change} />
        </FormSection>

        <FormSection title={t.identity.label} error={error("identityId")} onLayoutY={(y) => remember("identityId", y)}>
          <IdentityField
            identities={data.identities}
            selected={form.identityId}
            onSelect={(identityId) => change({ identityId })}
            onAdd={actions.addIdentity}
          />
        </FormSection>

        {habitId !== null && data.live !== null ? (
          <FormSection title={t.state.label}>
            <HabitStateSection
              live={data.live}
              onPause={() => void actions.pause(habitId)}
              onResume={() => void actions.resume(habitId)}
              onArchive={() => void archive()}
              onUnarchive={() => void actions.unarchive(habitId)}
            />
          </FormSection>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={habitId === null ? t.create : t.save}
          onPress={() => void save()}
          loading={busy}
          testID="habit-save"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((th) => ({
  fill: { flex: 1 },
  content: { paddingHorizontal: th.spacing.xl, paddingBottom: th.spacing.xl, gap: th.spacing.xl },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: th.spacing.sm },
  footer: {
    paddingHorizontal: th.spacing.xl,
    paddingTop: th.spacing.md,
    paddingBottom: th.spacing.lg,
    borderTopWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.background,
  },
}));
