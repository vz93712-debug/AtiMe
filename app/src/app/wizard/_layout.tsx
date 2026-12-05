import React from "react";
import { Stack } from "expo-router";
import { useThemeStore } from "../../store/themeStore";

export default function WizardLayout() {
  const theme = useThemeStore((s) => s.getActiveTheme());

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
        animation: "slide_from_right", // Нативная анимация перехода
      }}
    >
      <Stack.Screen name="index" />
      {/* Сюда потом добавим step1, step2, step3, final */}
    </Stack>
  );
}
