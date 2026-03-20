import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, UserPlus } from "lucide-react-native";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";
import { AuthInput, PrimaryButton } from "../../components/ui/AuthComponents";

export default function RegisterScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  // ДОСТАЕМ НОВЫЙ БОЕВОЙ МЕТОД ИЗ СТОРА
  const registerWithEmail = useAuthStore((s) => s.registerWithEmail);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    // 1. Базовая валидация
    if (!username.trim() || !email.trim() || !password) {
      Alert.alert("Ошибка", "Пожалуйста, заполните все поля");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Ошибка", "Пароль должен содержать минимум 6 символов");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert("Ошибка", "Введите корректный email адрес");
      return;
    }

    setIsLoading(true);

    try {
      // 2. ВЫЗЫВАЕМ АСИНХРОННЫЙ МЕТОД РЕГИСТРАЦИИ
      await registerWithEmail(username, email, password);

      // Если метод отработал без ошибок, юзер и токен уже в сторе!
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert("Ошибка регистрации", error.message || "Что-то пошло не так. Проверьте подключение к интернету.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ChevronLeft size={28} color={theme.colors.textPure} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.colors.textPure }]}>
          Create Identity
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Join ATIME to sync goals and achieve more.
        </Text>

        <View style={styles.form}>
          <AuthInput
            placeholder="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="words"
          />
          <AuthInput
            placeholder="Email Address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <AuthInput
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <PrimaryButton
            title="SIGN UP"
            icon={
              <UserPlus
                size={18}
                color={theme.colors.textOnAccent || "#141218"}
              />
            }
            onPress={handleRegister}
            isLoading={isLoading}
          />
        </View>

        <TouchableOpacity
          style={styles.footer}
          onPress={() => router.replace("/(auth)/email-login")}
        >
          <Text style={{ fontSize: 13, color: theme.colors.textSecondary }}>
            Already have an account?{" "}
            <Text
              style={{ color: theme.colors.accentPrimary, fontWeight: "bold" }}
            >
              Sign In
            </Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 60, paddingHorizontal: 16, paddingBottom: 20 },
  backButton: { padding: 8, marginLeft: -8 },
  content: { flex: 1, paddingHorizontal: 24 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 8 },
  subtitle: { fontSize: 14, marginBottom: 32, lineHeight: 20 },
  form: { gap: 16, marginBottom: 32 },
  footer: { alignItems: "center", marginTop: "auto", paddingBottom: 40 },
});
