import { ActivityIndicator, Pressable } from "react-native";

import { makeStyles, useTheme, type ColorToken } from "../theme";
import { AppText } from "./AppText";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Идёт действие: кнопка недоступна, вместо подписи индикатор. */
  loading?: boolean;
  accessibilityHint?: string;
  testID?: string;
};

const COLORS: Record<ButtonVariant, { bg: ColorToken | null; fg: ColorToken }> = {
  primary: { bg: "accent", fg: "onAccent" },
  secondary: { bg: "accentSoft", fg: "onAccentSoft" },
  ghost: { bg: null, fg: "accent" },
  danger: { bg: "danger", fg: "onDanger" },
};

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  accessibilityHint,
  testID,
}: Props) {
  const t = useTheme();
  const styles = useStyles();
  const { bg, fg } = COLORS[variant];
  const inactive = disabled || loading;
  const fgColor = t.colors[fg];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg ? t.colors[bg] : "transparent" },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fgColor} />
      ) : (
        <AppText variant="label" style={{ color: fgColor }} numberOfLines={2}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  base: {
    minHeight: t.minTouchTarget,
    minWidth: t.minTouchTarget,
    paddingHorizontal: t.spacing.xl,
    paddingVertical: t.spacing.sm,
    borderRadius: t.radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.85 },
  // Недоступная кнопка по WCAG не обязана держать контраст
  disabled: { opacity: 0.5 },
}));
