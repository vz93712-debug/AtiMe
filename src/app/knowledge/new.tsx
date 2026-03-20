import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  X,
  FileText,
  Play,
  File,
  Link2,
  CheckSquare,
  Square,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

// WATERMELON DB
import { database } from "../../database";
import Material from "../../database/models/Material";
import Task from "../../database/models/Task";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";

// Используем правильные типы, согласованные с бэкендом
type MaterialType = "link" | "video" | "note";

const TYPES: { id: MaterialType; label: string; icon: any }[] = [
  { id: "link", label: "LINK", icon: Link2 },
  { id: "video", label: "VIDEO", icon: Play },
  { id: "note", label: "NOTE", icon: FileText },
];

export default function NewMaterialScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  // Достаем ID текущего пользователя
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || "u1";

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState<MaterialType>("note");
  const [sendToInbox, setSendToInbox] = useState(false);

  const handleClose = () => {
    router.back();
  };

  const handleSave = async () => {
    if (!title.trim()) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    try {
      await database.write(async () => {
        // 1. Сохраняем в Базу Знаний (таблица materials)
        await database.get<Material>("materials").create((m) => {
          m.ownerId = currentUserId; // Используем реальный ID
          m.title = title.trim();
          m.text = content.trim();
          m.type = type;
          m.source = "MANUAL ENTRY";
        });

        // 2. Если галочка активна, дублируем как задачу в Инбокс (таблица tasks)
        if (sendToInbox) {
          await database.get<Task>("tasks").create((t) => {
            t.text = `Изучить: ${title.trim()}`;
            t.description = content.trim();
            t.status = "in_progress";
            t.ownerId = currentUserId; // Используем реальный ID
            t.quadrant = 4;
            t.isMaterial = true; // СТАВИМ TRUE, чтобы в инбоксе была иконка ПАПКИ!
            t.isDeadline = false;
          });
        }
      });

      router.navigate("/(tabs)/knowledge");
    } catch (error) {
      console.error("Ошибка при сохранении материала:", error);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          DATA VAULT // NEW ENTRY
        </Text>
        <TouchableOpacity onPress={handleClose} style={styles.iconBtn}>
          <X size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* SELECTOR: TYPE */}
        <View
          style={[
            styles.typeContainer,
            { borderColor: theme.colors.borderMain },
          ]}
        >
          {TYPES.map((t) => {
            const isActive = type === t.id;
            const Icon = t.icon;
            return (
              <TouchableOpacity
                key={t.id}
                style={[
                  styles.typeBtn,
                  isActive && { backgroundColor: theme.colors.surfaceCard },
                ]}
                onPress={() => setType(t.id)}
                activeOpacity={0.8}
              >
                <Icon
                  size={14}
                  color={
                    isActive
                      ? theme.colors.textPure
                      : theme.colors.textSecondary
                  }
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.typeText,
                    {
                      color: isActive
                        ? theme.colors.textPure
                        : theme.colors.textSecondary,
                    },
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* INPUT: TITLE */}
        <View
          style={[
            styles.card,
            { borderColor: theme.colors.borderMain, marginBottom: 12 },
          ]}
        >
          <Text style={[styles.cardLabel, { color: theme.colors.textPure }]}>
            MATERIAL TITLE
          </Text>
          <TextInput
            style={[styles.input, { color: theme.colors.textPure }]}
            placeholder="Название материала..."
            placeholderTextColor={theme.colors.textSecondary}
            value={title}
            onChangeText={setTitle}
            multiline
            autoFocus
            textAlignVertical="top"
          />
        </View>

        {/* INPUT: CONTENT / LINK */}
        <View
          style={[
            styles.card,
            {
              borderColor: theme.colors.borderMain,
              paddingTop: 16,
              paddingBottom: 16,
            },
          ]}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Link2
              size={14}
              color={theme.colors.textSecondary}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.cardLabel,
                { color: theme.colors.textSecondary, marginBottom: 0 },
              ]}
            >
              CONTENT // URL
            </Text>
          </View>
          <TextInput
            style={[styles.inputDesc, { color: theme.colors.textPure }]}
            placeholder={
              type === "note"
                ? "Введите текст заметки..."
                : "Вставьте ссылку на материал..."
            }
            placeholderTextColor={theme.colors.borderLight}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            autoCorrect={false}
            autoCapitalize="none"
          />
        </View>

        {/* INBOX REMINDER TOGGLE */}
        <TouchableOpacity
          style={[
            styles.inboxToggleCard,
            {
              backgroundColor: theme.colors.surfaceCard,
              borderColor: theme.colors.borderMain,
            },
          ]}
          activeOpacity={0.7}
          onPress={() => setSendToInbox(!sendToInbox)}
        >
          <View style={styles.inboxToggleInfo}>
            <Text
              style={[
                styles.inboxToggleTitle,
                { color: theme.colors.textPure },
              ]}
            >
              Отправить в Инбокс
            </Text>
            <Text
              style={[
                styles.inboxToggleSub,
                { color: theme.colors.textSecondary },
              ]}
            >
              СОЗДАТЬ ЗАДАЧУ ДЛЯ ИЗУЧЕНИЯ
            </Text>
          </View>
          {sendToInbox ? (
            <CheckSquare size={24} color={theme.colors.accentPrimary} />
          ) : (
            <Square size={24} color={theme.colors.textSecondary} />
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* BOTTOM BUTTON */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.mainBtn,
            {
              backgroundColor: theme.colors.accentPrimary,
              opacity: title.trim() ? 1 : 0.5,
            },
          ]}
          disabled={!title.trim()}
          onPress={handleSave}
        >
          <Text style={[styles.mainBtnText, { color: "#141218" }]}>
            SAVE TO DATA VAULT
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  iconBtn: { padding: 4 },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },

  typeContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
    height: 48,
  },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
  },
  typeText: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
  },

  card: { borderWidth: 1, borderRadius: 16, padding: 20, marginBottom: 16 },
  cardLabel: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
    marginBottom: 16,
  },
  input: {
    fontSize: 18,
    lineHeight: 26,
    minHeight: 40,
    fontFamily: Platform.OS === "ios" ? "System" : "Roboto",
  },
  inputDesc: {
    fontSize: 14,
    lineHeight: 22,
    minHeight: 80,
    fontFamily: Platform.OS === "ios" ? "System" : "Roboto",
  },

  inboxToggleCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 8,
  },
  inboxToggleInfo: { flex: 1 },
  inboxToggleTitle: { fontSize: 15, fontWeight: "600", marginBottom: 4 },
  inboxToggleSub: {
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
    textTransform: "uppercase",
  },

  footer: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 16 },
  mainBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  mainBtnText: {
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
  },
});
