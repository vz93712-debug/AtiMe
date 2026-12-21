// Корневой стек: тема, фон экранов и место для тостов. Вкладки — группа
// (tabs), лист задачи — прозрачная модалка; выбор темы — срез «Настройки».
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
      >
        <Stack.Screen
          name="task/[id]"
          options={{
            presentation: "transparentModal",
            animation: "fade",
            contentStyle: { backgroundColor: "transparent" },
          }}
        />
      </Stack>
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
