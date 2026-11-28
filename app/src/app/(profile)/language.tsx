import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, Check, Globe } from "lucide-react-native";

import { useThemeStore } from "../../store/themeStore";

export default function LanguageScreen() {
  const router = useRouter();
  const theme = useThemeStore((s) => s.getActiveTheme());

  // Временный локальный стейт для UI. Позже перенесем в настройки аккаунта/zustand
  const [language, setLanguage] = useState<"en" | "ru">("en");

  const LanguageOption = ({
    id,
    title,
    icon: Icon,
  }: {
    id: "en" | "ru";
    title: string;
    icon: any;
  }) => {
    const isSelected = language === id;
    return (
      <TouchableOpacity
        style={[
          styles.optionCard,
          { borderBottomColor: theme.colors.borderLight },
          isSelected && { backgroundColor: theme.colors.accentPrimary + "15" },
        ]}
        onPress={() => setLanguage(id)}
      >
        <Icon
          color={
            isSelected ? theme.colors.accentPrimary : theme.colors.textSecondary
          }
          size={24}
        />
        <Text
          style={[
            styles.optionTitle,
            {
              color: isSelected
                ? theme.colors.accentPrimary
                : theme.colors.textPure,
            },
          ]}
        >
          {title}
        </Text>
        {isSelected && <Check size={20} color={theme.colors.accentPrimary} />}
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.iconButton}
        >
          <ChevronLeft size={28} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          Language & Region
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.content}>
        <Text
          style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}
        >
          LANGUAGE
        </Text>
        <View
          style={[
            styles.listGroup,
            {
              backgroundColor: theme.colors.surfaceCard,
              borderColor: theme.colors.borderMain,
            },
          ]}
        >
          <LanguageOption id="en" title="English (US)" icon={Globe} />
          <LanguageOption id="ru" title="Russian (Русский)" icon={Globe} />
        </View>
        <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
          Changing the language will update the interface text throughout the
          app. Some features may require a restart to fully apply.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  headerTitle: { fontSize: 18, fontWeight: "600", letterSpacing: 1 },
  iconButton: { padding: 8 },
  content: { paddingHorizontal: 24, paddingTop: 16 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 8,
    marginLeft: 4,
  },
  listGroup: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
  },
  optionTitle: { flex: 1, marginLeft: 16, fontSize: 16, fontWeight: "500" },
  hint: { marginTop: 16, fontSize: 13, lineHeight: 18, paddingHorizontal: 4 },
});
