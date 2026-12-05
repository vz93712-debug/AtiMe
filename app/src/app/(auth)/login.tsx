import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";
import {
  PrimaryButton,
  OutlineButton,
} from "../../components/ui/AuthComponents";

export default function WelcomeScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  // Вход через Google убран в R1 (v2 без аккаунтов до этапа M2).
  const { continueAsGuest } = useAuthStore();

  // index.tsx решает, куда вести, только при старте приложения, поэтому после
  // входа гостем переходим сами, как это делают email-login и register.
  const handleGuest = () => {
    continueAsGuest();
    router.replace("/(tabs)");
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.topSection}>
        <View
          style={[
            styles.logoPlaceholder,
            { borderColor: theme.colors.accentPrimary },
          ]}
        />
        <Text style={[styles.title, { color: theme.colors.textPure }]}>
          ATIME
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Синхронизируй цели. Выполняй задачи.{"\n"}Достигай большего вместе с
          друзьями.
        </Text>
      </View>

      <View style={styles.bottomSection}>
        <View style={styles.authButtonsGroup}>
          <OutlineButton
            title="Continue with Email"
            onPress={() => router.push("/(auth)/email-login")}
          />

        </View>

        <View style={styles.dividerContainer}>
          <View
            style={[
              styles.dividerLine,
              { backgroundColor: theme.colors.borderMain },
            ]}
          />
          <Text
            style={[styles.dividerText, { color: theme.colors.textSecondary }]}
          >
            OR
          </Text>
          <View
            style={[
              styles.dividerLine,
              { backgroundColor: theme.colors.borderMain },
            ]}
          />
        </View>

        <PrimaryButton title="Try as Guest (Local)" onPress={handleGuest} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },
  topSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 60,
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  bottomSection: { paddingBottom: 48, width: "100%" },
  authButtonsGroup: { gap: 12, marginBottom: 24 },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 24,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { marginHorizontal: 16, fontSize: 12, fontWeight: "600" },
});
