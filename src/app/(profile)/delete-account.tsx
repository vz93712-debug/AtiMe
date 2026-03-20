import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, AlertTriangle } from "lucide-react-native";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";
import { OutlineButton } from "../../components/ui/AuthComponents";

export default function DeleteAccountScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    if (!password.trim()) {
      Alert.alert("Password Required", "Please enter your password to confirm deletion.");
      return;
    }

    setIsLoading(true);
    try {
      // Вызываем боевую функцию, которая отправляет запрос и чистит локальную БД
      await deleteAccount(password);
      router.replace("/(auth)/login");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to delete account");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft size={28} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>Delete Account</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.content}>
        <View style={[styles.warningIcon, { backgroundColor: theme.colors.p4 + "20" }]}>
          <AlertTriangle size={48} color={theme.colors.p4} />
        </View>

        <Text style={[styles.title, { color: theme.colors.textPure }]}>Are you absolutely sure?</Text>

        <View style={[styles.warningBox, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
          <Text style={[styles.warningText, { color: theme.colors.textSecondary }]}>
            This action <Text style={{ color: theme.colors.p4, fontWeight: "bold" }}>cannot be undone</Text>.
            This will permanently delete your account, remove all your goals, tasks, and network connections from our servers.
          </Text>
        </View>

        <TextInput
          style={[styles.input, { color: theme.colors.textPure, borderColor: theme.colors.borderMain, backgroundColor: theme.colors.surfaceCard }]}
          placeholder="Enter password to confirm"
          placeholderTextColor={theme.colors.textSecondary}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.deleteButton, { backgroundColor: theme.colors.p4, opacity: isLoading ? 0.6 : 1 }]}
            onPress={handleDelete}
            disabled={isLoading}
          >
            <Text style={styles.deleteButtonText}>{isLoading ? "Deleting..." : "Yes, delete my account"}</Text>
          </TouchableOpacity>

          <OutlineButton title="Cancel, keep my account" onPress={() => router.back()} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 60, paddingHorizontal: 16, paddingBottom: 20 },
  headerTitle: { fontSize: 18, fontWeight: "600", letterSpacing: 1 },
  iconButton: { padding: 8 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 32, alignItems: "center" },
  warningIcon: { width: 96, height: 96, borderRadius: 48, justifyContent: "center", alignItems: "center", marginBottom: 24 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 24, textAlign: "center" },
  warningBox: { padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 24 },
  warningText: { fontSize: 15, lineHeight: 22, textAlign: "center" },
  input: { width: "100%", padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 40, fontSize: 16 },
  actions: { width: "100%", gap: 16, marginTop: "auto", paddingBottom: 60 },
  deleteButton: { width: "100%", padding: 16, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  deleteButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "bold" },
});
