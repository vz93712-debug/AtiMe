import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "react-native";

import { useThemeStore } from "../store/themeStore";
import "../database";
import { useAutoSync } from "../hooks/useAutoSync";

export default function RootLayout() {
  const theme = useThemeStore((s) => s.getActiveTheme());

  useAutoSync();

  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor={theme.colors.background}
      />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
          animation: "fade",
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(profile)" />
        <Stack.Screen name="wizard" />
        <Stack.Screen name="goal/new" />
        <Stack.Screen name="goal/structure" />
        <Stack.Screen name="goal/[id]" />
      </Stack>
    </>
  );
}
