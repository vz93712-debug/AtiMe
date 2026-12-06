// Цветовые токены (FE-7). Тёмная тема продолжает тёмную тему v1: те же фоны
// и сиреневый акцент. Светлая собрана заново: у v1 приглушённый текст давал
// 2.5:1 (ERR-27). Пары в CONTRAST_RULES проверяет тест в обеих темах.

export type ColorTokens = {
  /** Фон экрана */
  background: string;
  /** Зона на экране: секция, часть дня */
  surface: string;
  /** Карточка поверх зоны */
  surfaceRaised: string;
  /** Декоративная граница карточек и разделителей */
  border: string;
  /** Контур полей ввода и контурных кнопок, не ниже 3:1 */
  outline: string;
  text: string;
  textSecondary: string;
  /** Подсказки и плейсхолдеры; тоже не ниже 4.5:1 */
  textMuted: string;
  accent: string;
  onAccent: string;
  accentSoft: string;
  onAccentSoft: string;
  success: string;
  onSuccess: string;
  danger: string;
  onDanger: string;
  /** Тосты: инверсия фона, как snackbar */
  inverseSurface: string;
  onInverseSurface: string;
  inverseAccent: string;
  /** Затемнение под листом; прозрачность задаёт сам экран */
  scrim: string;
};

export type ColorToken = keyof ColorTokens;

export const darkColors: ColorTokens = {
  background: "#141218",
  surface: "#1D1B20",
  surfaceRaised: "#2B2930",
  border: "#49454F",
  outline: "#938F99",
  text: "#F4EFF4",
  textSecondary: "#CAC4D0",
  textMuted: "#A9A3B0",
  accent: "#D0BCFF",
  onAccent: "#381E72",
  accentSoft: "#4F378B",
  onAccentSoft: "#EADDFF",
  success: "#8BD8A0",
  onSuccess: "#00391C",
  danger: "#F2B8B5",
  onDanger: "#601410",
  inverseSurface: "#E6E0E9",
  onInverseSurface: "#322F35",
  inverseAccent: "#6750A4",
  scrim: "#000000",
};

export const lightColors: ColorTokens = {
  background: "#FEF7FF",
  surface: "#F3EDF7",
  surfaceRaised: "#FFFFFF",
  border: "#CAC4D0",
  outline: "#79747E",
  text: "#1D1B20",
  textSecondary: "#49454F",
  textMuted: "#605D66",
  accent: "#6750A4",
  onAccent: "#FFFFFF",
  accentSoft: "#EADDFF",
  onAccentSoft: "#21005D",
  success: "#1B6D3A",
  onSuccess: "#FFFFFF",
  danger: "#B3261E",
  onDanger: "#FFFFFF",
  inverseSurface: "#322F35",
  onInverseSurface: "#F5EFF7",
  inverseAccent: "#D0BCFF",
  scrim: "#000000",
};

/** Текст и значимая графика по WCAG 1.4.3 и 1.4.11. */
export const MIN_TEXT_CONTRAST = 4.5;
export const MIN_UI_CONTRAST = 3;

export type ContrastRule = {
  fg: ColorToken;
  bg: ColorToken;
  min: number;
};

const BACKGROUNDS: ColorToken[] = ["background", "surface", "surfaceRaised"];
const TEXT_ON_BACKGROUNDS: ColorToken[] = [
  "text",
  "textSecondary",
  "textMuted",
  "accent",
  "success",
  "danger",
];

/** Все пары «цвет поверх фона», которые встречаются в интерфейсе. */
export const CONTRAST_RULES: ContrastRule[] = [
  ...TEXT_ON_BACKGROUNDS.flatMap((fg) =>
    BACKGROUNDS.map((bg) => ({ fg, bg, min: MIN_TEXT_CONTRAST })),
  ),
  { fg: "onAccent", bg: "accent", min: MIN_TEXT_CONTRAST },
  { fg: "onAccentSoft", bg: "accentSoft", min: MIN_TEXT_CONTRAST },
  { fg: "onSuccess", bg: "success", min: MIN_TEXT_CONTRAST },
  { fg: "onDanger", bg: "danger", min: MIN_TEXT_CONTRAST },
  { fg: "onInverseSurface", bg: "inverseSurface", min: MIN_TEXT_CONTRAST },
  { fg: "inverseAccent", bg: "inverseSurface", min: MIN_TEXT_CONTRAST },
  ...BACKGROUNDS.map((bg) => ({
    fg: "outline" as const,
    bg,
    min: MIN_UI_CONTRAST,
  })),
];
