import { darkColors, lightColors, type ColorTokens } from "./palette";
import { MIN_TOUCH_TARGET, radius, spacing, typography } from "./tokens";

export type ColorScheme = "light" | "dark";
/** Совпадает с settings.theme (DOC-04): system, light, dark. */
export type ThemePreference = "system" | ColorScheme;

export type AppTheme = {
  scheme: ColorScheme;
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  minTouchTarget: number;
};

const base = { spacing, radius, typography, minTouchTarget: MIN_TOUCH_TARGET };

export const lightTheme: AppTheme = { scheme: "light", colors: lightColors, ...base };
export const darkTheme: AppTheme = { scheme: "dark", colors: darkColors, ...base };

/** Без подсказки системы берём тёмную тему: так выглядело приложение в v1. */
export const FALLBACK_SCHEME: ColorScheme = "dark";

export function resolveScheme(
  preference: ThemePreference,
  system: string | null | undefined,
): ColorScheme {
  if (preference !== "system") return preference;
  return system === "light" || system === "dark" ? system : FALLBACK_SCHEME;
}

export function themeFor(scheme: ColorScheme): AppTheme {
  return scheme === "light" ? lightTheme : darkTheme;
}
