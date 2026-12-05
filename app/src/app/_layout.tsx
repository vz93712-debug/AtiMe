// Корневой стек: тема, фон экранов и место для тостов. Вкладки и экраны M1
// появятся в срезах R8; выбор темы из настроек — в срезе «Настройки».
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { ThemeProvider, useTheme } from "../shared/theme";
import { ToastHost } from "../shared/ui";

function ThemedStack() {
  const theme = useTheme();
  return (
    <>
      <StatusBar style={theme.scheme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      />
      <ToastHost />
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider root>
      <ThemedStack />
    </ThemeProvider>
  );
}
