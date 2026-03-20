import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";

// Импортируем GoogleSignin
import {
  GoogleSignin,
  statusCodes,
} from "@react-native-google-signin/google-signin";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";
import {
  PrimaryButton,
  OutlineButton,
} from "../../components/ui/AuthComponents";

export default function WelcomeScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  // ДОСТАЕМ НОВЫЕ БОЕВЫЕ МЕТОДЫ ИЗ СТОРА
  const { loginWithGoogle, continueAsGuest } = useAuthStore();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Конфигурируем GoogleSignin при загрузке экрана
  useEffect(() => {
    GoogleSignin.configure({
      // TODO: Вставь сюда Web Client ID от бэкендеров
      webClientId: "ТВОЙ_WEB_CLIENT_ID_ОТ_БЕКЕНДА.apps.googleusercontent.com",
      offlineAccess: true,
      forceCodeForRefreshToken: true,
    });
  }, []);

  const handleGoogleLogin = async () => {
    if (isGoogleLoading) return;

    try {
      setIsGoogleLoading(true);

      // Проверяем, доступны ли сервисы Google Play на устройстве
      await GoogleSignin.hasPlayServices();

      // Вызываем нативное окно авторизации
      const userInfo: any = await GoogleSignin.signIn();

      // В новых версиях либы данные лежат в .data, в старых - на верхнем уровне
      const idToken = userInfo?.idToken || userInfo?.data?.idToken;

      if (!idToken) {
        throw new Error("Не удалось получить JWT токен от Google");
      }

      console.log("Получен токен от Google. Отправляем на наш бекенд...");

      // ВЫЗЫВАЕМ АСИНХРОННЫЙ МЕТОД ЛОГИНА ЧЕРЕЗ GOOGLE
      await loginWithGoogle(idToken);

      // Успешно! Юзер и наш собственный токен уже в сторе
      setIsGoogleLoading(false);
      router.replace("/(tabs)");

    } catch (error: any) {
      setIsGoogleLoading(false);

      // Обработка типичных ошибок отмены или сбоев
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        console.log("Юзер закрыл окно авторизации");
      } else if (error.code === statusCodes.IN_PROGRESS) {
        console.log("Авторизация уже в процессе");
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert(
          "Ошибка",
          "Сервисы Google Play недоступны на этом устройстве"
        );
      } else {
        Alert.alert(
          "Ошибка авторизации",
          error.message || "Не удалось связаться с сервером"
        );
        console.error(error);
      }
    }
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

          <View style={{ opacity: isGoogleLoading ? 0.6 : 1 }}>
            <OutlineButton
              title={isGoogleLoading ? "Connecting..." : "Continue with Google"}
              icon={
                <Text
                  style={{ fontWeight: "bold", fontSize: 16, color: "#4285F4" }}
                >
                  G
                </Text>
              }
              onPress={handleGoogleLogin}
            />
          </View>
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

        <PrimaryButton title="Try as Guest (Local)" onPress={continueAsGuest} />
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
