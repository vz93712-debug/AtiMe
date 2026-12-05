import { TextInput, View, type TextInputProps } from "react-native";

import { makeStyles, useTheme } from "../theme";
import { AppText } from "./AppText";

type Props = Pick<
  TextInputProps,
  "value" | "onChangeText" | "onSubmitEditing" | "placeholder" | "maxLength" | "autoFocus" | "returnKeyType"
> & {
  /** Подпись над полем; она же подпись для TalkBack. */
  label: string;
  error?: string;
  testID?: string;
};

/** Однострочное поле ввода в цветах темы. */
export function TextField({ label, error, testID, ...input }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.root}>
      <AppText variant="label" tone="secondary">
        {label}
      </AppText>
      <TextInput
        {...input}
        accessibilityLabel={label}
        placeholderTextColor={theme.colors.textMuted}
        selectionColor={theme.colors.accent}
        style={[styles.input, error ? styles.inputError : null]}
        testID={testID}
      />
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { gap: t.spacing.xs, flex: 1 },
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
  inputError: { borderColor: t.colors.danger },
}));
