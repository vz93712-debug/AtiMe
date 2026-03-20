import { create } from "zustand";
import { Appearance } from "react-native";
import { darkTheme, lightTheme, ThemeType } from "../theme";

type ThemeMode = "light" | "dark" | "system";

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  getActiveTheme: () => ThemeType;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: "dark", // Значение по умолчанию ( не совпадает с БД UserSettings)

  setMode: (mode) => set({ mode }),

  // Умный селектор: вычисляет реальную тему, если выбрано "system"
  getActiveTheme: () => {
    const { mode } = get();
    if (mode === "system") {
      const systemTheme = Appearance.getColorScheme();
      return systemTheme === "light" ? lightTheme : darkTheme;
    }
    return mode === "light" ? lightTheme : darkTheme;
  },
}));
