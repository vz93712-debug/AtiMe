import { Text, type TextProps } from "react-native";

import { useTheme, type ColorToken, type TypographyVariant } from "../theme";

export type TextTone = "primary" | "secondary" | "muted" | "accent" | "danger" | "success";

const TONE_TOKEN: Record<TextTone, ColorToken> = {
  primary: "text",
  secondary: "textSecondary",
  muted: "textMuted",
  accent: "accent",
  danger: "danger",
  success: "success",
};

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  tone?: TextTone;
};

/** Текст с типографикой и цветом из темы. Заголовки помечены для TalkBack. */
export function AppText({ variant = "body", tone = "primary", style, ...rest }: AppTextProps) {
  const t = useTheme();
  const isHeader = variant === "title" || variant === "heading";
  return (
    <Text
      accessibilityRole={isHeader ? "header" : undefined}
      {...rest}
      style={[t.typography[variant], { color: t.colors[TONE_TOKEN[tone]] }, style]}
    />
  );
}
