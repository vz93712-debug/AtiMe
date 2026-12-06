import { TextInput, View, type TextInputProps } from "react-native";

import { makeStyles, useTheme } from "../theme";
import { AppText } from "./AppText";

type Props = Pick<
  TextInputProps,
  "value" | "onChangeText" | "onSubmitEditing" | "placeholder" | "maxLength" | "autoFocus" | "returnKeyType" | "multiline"
> & {
  /** Подпись над полем; она же подпись для TalkBack. */
  label: string;
  /** Подпись только для TalkBack: заголовок поля уже нарисован рядом. */
  hideLabel?: boolean;
  /** Пояснение под полем. */
  hint?: string;
  error?: string;
  /** large — крупный главный текст без рамки, как название в v1. */
  size?: "body" | "large";
  testID?: string;
};

/** Поле ввода в цветах темы. */
export function TextField({ label, hideLabel = false, hint, error, size = "body", testID, ...input }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.root}>
      {hideLabel ? null : (
        <AppText variant="label" tone="secondary">
          {label}
        </AppText>
      )}
      <TextInput
        {...input}
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={theme.colors.textMuted}
        selectionColor={theme.colors.accent}
        style={[size === "large" ? styles.large : styles.input, error ? styles.inputError : null]}
        testID={testID}
      />
      {hint ? (
        <AppText variant="caption" tone="secondary">
          {hint}
        </AppText>
      ) : null}
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { gap: t.spacing.xs },
  input: {
    ...t.typography.body,
    color: t.colors.text,
    backgroundColor: t.colors.surface,
    borderColor: t.colors.outline,
    borderWidth: 1,
    borderRadius: t.radius.md,
    paddingHorizontal: t.spacing.md,
    minHeight: t.minTouchTarget,
  },
  large: {
    ...t.typography.title,
    color: t.colors.text,
    borderBottomWidth: 1,
    borderColor: t.colors.outline,
    paddingVertical: t.spacing.sm,
    minHeight: t.minTouchTarget,
  },
  inputError: { borderColor: t.colors.danger },
}));
