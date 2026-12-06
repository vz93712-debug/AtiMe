import { useState } from "react";
import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Button, TextField } from "../../../shared/ui";
import { useOnboardingActions } from "../model/useOnboardingActions";
import { ChoiceCard } from "./ChoiceCard";
import { OnboardingFrame } from "./OnboardingFrame";

const t = ru.onboarding.identity;
const TITLE_MAX = 80;

type PresetKey = keyof typeof t.presets;
const PRESETS = Object.keys(t.presets) as PresetKey[];

type Props = {
  step: number;
  total: number;
  /** Идентичность сохранена: следующий шаг. */
  onDone: () => void;
};

/** Онбординг, шаг идентичности (FR-ONB-01): 6 готовых вариантов или свой текст. */
export function IdentityStepScreen({ step, total, onDone }: Props) {
  const styles = useStyles();
  const actions = useOnboardingActions();
  const [preset, setPreset] = useState<PresetKey | null>(null);
  const [custom, setCustom] = useState("");
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const title = custom.trim() !== "" ? custom.trim() : preset !== null ? t.presets[preset] : "";
  const empty = title === "";

  const next = async () => {
    setSubmitted(true);
    if (empty || busy) return;
    setBusy(true);
    const id = await actions.saveIdentity(title, createdId);
    setBusy(false);
    if (id === null) return;
    setCreatedId(id);
    onDone();
  };

  return (
    <OnboardingFrame
      step={step}
      total={total}
      title={t.title}
      body={t.body}
      testID="onboarding-identity"
      footer={<Button label={ru.onboarding.next} onPress={() => void next()} loading={busy} testID="onboarding-next" />}
    >
      <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={t.presetsLabel}>
        {PRESETS.map((key) => (
          <ChoiceCard
            key={key}
            label={t.presets[key]}
            selected={preset === key && custom.trim() === ""}
            onPress={() => {
              setPreset(key);
              setCustom("");
            }}
            testID={`identity-preset-${key}`}
          />
        ))}
      </View>
      <TextField
        label={t.customLabel}
        placeholder={t.customPlaceholder}
        value={custom}
        onChangeText={setCustom}
        maxLength={TITLE_MAX}
        returnKeyType="done"
        onSubmitEditing={() => void next()}
        testID="identity-custom"
      />
      {submitted && empty ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {t.empty}
        </AppText>
      ) : null}
    </OnboardingFrame>
  );
}

const useStyles = makeStyles((th) => ({
  group: { gap: th.spacing.sm },
}));
