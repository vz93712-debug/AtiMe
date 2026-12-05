import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";

import { useTheme } from "./ThemeProvider";
import type { AppTheme } from "./theme";

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Стили от темы: `const useStyles = makeStyles((t) => ({ ... }))` рядом с
 * компонентом, `const styles = useStyles()` внутри. Тем всего две, поэтому
 * таблица стилей создаётся один раз на тему.
 */
export function makeStyles<T extends NamedStyles>(
  factory: (theme: AppTheme) => T,
): () => Readonly<T> {
  const cache = new Map<AppTheme, Readonly<T>>();
  return function useStyles(): Readonly<T> {
    const theme = useTheme();
    let styles = cache.get(theme);
    if (!styles) {
      styles = StyleSheet.create(factory(theme));
      cache.set(theme, styles);
    }
    return styles;
  };
}
