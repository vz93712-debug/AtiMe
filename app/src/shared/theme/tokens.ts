// Размеры, общие для обеих тем. Шрифт системный: свой шрифт добавим, если
// он появится в прототипе M0.
import type { TextStyle } from "react-native";

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

/** NFR-08: зона нажатия не меньше 48 dp. */
export const MIN_TOUCH_TARGET = 48;

type TypeStyle = Required<Pick<TextStyle, "fontSize" | "lineHeight" | "fontWeight">>;

export const typography = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: "600" },
  body: { fontSize: 16, lineHeight: 22, fontWeight: "400" },
  label: { fontSize: 15, lineHeight: 20, fontWeight: "600" },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
} as const satisfies Record<string, TypeStyle>;

export type TypographyVariant = keyof typeof typography;
