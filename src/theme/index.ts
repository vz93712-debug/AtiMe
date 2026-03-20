export const darkTheme = {
  colors: {
    // Базовые фоны
    background: "#141218",
    canvas: "#0A0A0A",
    surfaceZone: "#1D1B20",
    surfaceCard: "#2B2930",
    surfaceHabit: "#282433",

    // Границы
    borderMain: "#38353F",
    borderLight: "#49454F",

    // Текстовые цвета (строго по шпаргалке)
    textPure: "#FFFFFF", // Основной светлый текст
    textSecondary: "#938F99", // Второстепенный текст
    textMuted: "#605D66", // Приглушенный текст (плейсхолдеры)

    // Акценты
    accentPrimary: "#D0BCFF", // Сиреневый акцент
    textOnAccent: "#141218", // КРИТИЧНО: Темный текст/иконки поверх accentPrimary
    accentHabitBg: "#302342",

    // Приоритеты Матрицы Эйзенхауэра
    p4: "#FF3B30", // Вес 4 (Важное Срочное) - Красный
    p3: "#FF9500", // Вес 3 - Оранжевый
    p2: "#FFCC00", // Вес 2 - Желтый
    p1: "#34C759", // Вес 1 - Зеленый
  },
  // Задел на будущее для стандартизации отступов
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
  },
};

export const lightTheme = {
  colors: {
    ...darkTheme.colors,
    background: "#FFFFFF",
    canvas: "#F4F4F5",
    surfaceZone: "#F9FAFB",
    surfaceCard: "#FFFFFF",

    borderMain: "#E5E7EB",
    borderLight: "#D1D5DB",

    textPure: "#141218",
    textSecondary: "#6B7280",
    textMuted: "#9CA3AF",

    accentPrimary: "#9333EA",
    textOnAccent: "#FFFFFF",
  },
  spacing: darkTheme.spacing,
  borderRadius: darkTheme.borderRadius,
};

export type ThemeType = typeof darkTheme;
