import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, LogIn } from "lucide-react-native";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";
import { AuthInput, PrimaryButton } from "../../components/ui/AuthComponents";

export default function EmailLoginScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  // Достаем новый асинхронный метод логина из стора
  const loginWithEmail = useAuthStore((s) => s.loginWithEmail);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Ошибка", "Введите email и пароль");
      return;
    }

    setIsLoading(true);

    try {
      // Вызываем боевой метод. Вся логика fetch скрыта внутри authStore
      await loginWithEmail(email, password);

      // Если метод отработал без выброса ошибки, юзер и токен уже в стейте!
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert("Ошибка авторизации", error.message || "Что-то пошло не так. Проверьте подключение к интернету.");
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
          Welcome Back
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Enter your email and password to access your account.
        </Text>

        <View style={styles.form}>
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
            title="AUTHENTICATE"
            icon={
              <LogIn size={18} color={theme.colors.textOnAccent || "#141218"} />
            }
            onPress={handleLogin}
            isLoading={isLoading}
          />
        </View>

        <TouchableOpacity
          style={styles.footer}
          onPress={() => router.push("/(auth)/register")}
        >
          <Text style={{ fontSize: 13, color: theme.colors.textSecondary }}>
            Don&apos;t have an account?{" "}
            <Text
              style={{ color: theme.colors.accentPrimary, fontWeight: "bold" }}
            >
              Sign Up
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
