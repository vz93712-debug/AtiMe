import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import * as SystemUI from "expo-system-ui";

import {
  darkTheme,
  resolveScheme,
  themeFor,
  type AppTheme,
  type ThemePreference,
} from "./theme";

const ThemeContext = createContext<AppTheme>(darkTheme);

type Props = {
  /** Выбор пользователя из настроек; до среза «Настройки» — system. */
  preference?: ThemePreference;
  /** Красить корневой фон окна; выключается у вложенных провайдеров. */
  root?: boolean;
  children: ReactNode;
};

export function ThemeProvider({ preference = "system", root = false, children }: Props) {
  const system = useColorScheme();
  const theme = themeFor(resolveScheme(preference, system));

  useEffect(() => {
    if (root) {
      // Фон под экранами виден при переходах и на старте; ошибку игнорируем:
      // на вебе и в тестах нативного модуля может не быть.
      SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
    }
  }, [root, theme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): AppTheme {
  return useContext(ThemeContext);
}
