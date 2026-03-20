import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  X,
  Flame,
  CalendarDays,
  Users,
  MoreHorizontal,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { database } from "../../database";
import Task from "../../database/models/Task";

import { useThemeStore } from "../../store/themeStore";
import { useWizardStore } from "../../store/wizardStore";
import { useAuthStore } from "../../store/authStore";

const { width } = Dimensions.get("window");

// Генерация случайного UUID для группы задач
// 🔥 Правильная генерация валидного UUID v4
const generateGroupUuid = () => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0,
      v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};
const generateCronString = (type: string, routineDays: string[]) => {
  if (type !== "routine") return null;
  if (routineDays.length === 0 || routineDays.length === 7) return "every";
  const dayMap: Record<string, string> = {
    "M-0": "1",
    "T-1": "2",
    "W-2": "3",
    "T-3": "4",
    "F-4": "5",
    "S-5": "6",
    "S-6": "0",
  };
  const cronDays = routineDays
    .map((d) => dayMap[d])
    .sort()
    .join(",");
  return `* * * * ${cronDays}`;
};

export default function WizardFinalScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || "u1";

  const {
    title,
    description,
    type,
    routineDays,
    scheduleType,
    date,
    timeZone,
    exactTime,
    deadline,
    editingTaskId,
    goalId,
    stageId,
    resetWizard,
    assigneeId,
  } = useWizardStore();

  const assigneeIds = (assigneeId as any as string[]) || [];

  const handleClose = () => {
    resetWizard();
    router.navigate("/(tabs)");
  };

  const handleSelectPriority = async (priorityCode: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    let taskDatetime = deadline ? new Date(deadline) : (date ? new Date(date) : new Date());
    taskDatetime.setHours(0, 0, 0, 0);

    let finalZone =
      scheduleType === "zone" && (timeZone as string) !== "ANYTIME"
        ? timeZone?.toLowerCase()
        : null;

    if (scheduleType === "exact" && exactTime) {
      const [hhStr, mmStr] = exactTime.split(":");
      const hh = parseInt(hhStr, 10);
      const mm = parseInt(mmStr, 10);
      taskDatetime.setHours(hh, mm, 0, 0);

      if (hh >= 6 && hh < 12) finalZone = "morning";
      else if (hh >= 12 && hh < 18) finalZone = "afternoon";
      else if (hh >= 18 && hh < 24) finalZone = "evening";
      else finalZone = null;
    }

    const cronString = generateCronString(type, routineDays);
    const numericPriority = parseInt(priorityCode.replace("p", ""));

    // Генерируем ID только если есть друзья в задаче
    const groupId = assigneeIds.length > 0 ? generateGroupUuid() : null;

    await database.write(async () => {
      const tasks = database.get<Task>("tasks");

      if (editingTaskId) {
        const task = await tasks.find(editingTaskId);
        await task.update((t) => {
          t.text = title;
          t.description = description;
          t.cron = cronString;
          t.isDeadline = !!deadline;
          t.datetime = taskDatetime;
          t.timeZone = finalZone;
          t.quadrant = numericPriority;
          t.goalId = goalId || null;
          t.stageId = stageId || null;
          // При редактировании groupId не трогаем, чтобы не развалить связи
        });
      } else {
        // 1. Создаем задачу для СЕБЯ
        await tasks.create((t) => {
          t.text = title;
          t.description = description;
          t.status = "in_progress";
          t.ownerId = currentUserId;
          t.isMaterial = false;
          t.cron = cronString;
          t.isDeadline = !!deadline;
          t.datetime = taskDatetime;
          t.timeZone = finalZone;
          t.quadrant = numericPriority;
          t.groupId = groupId; // 🔥 ИСПРАВЛЕНО НА groupId
          t.goalId = goalId || null;
          t.stageId = stageId || null;
        });

        // 2. Создаем задачи для ДРУЗЕЙ
        for (const friendId of assigneeIds) {
          await tasks.create((t) => {
            t.text = title;
            t.description = description;
            t.status = "in_progress";
            t.ownerId = friendId; // ID друга
            t.isMaterial = false;
            t.cron = cronString;
            t.isDeadline = !!deadline;
            t.datetime = taskDatetime;
            t.timeZone = finalZone;
            t.quadrant = numericPriority;
            t.groupId = groupId; // 🔥 ТАКАЯ ЖЕ СКРЕПКА
            t.goalId = goalId || null;
            t.stageId = stageId || null;
          });
        }
      }
    });

    resetWizard();
    router.navigate("/(tabs)");
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          ФИНАЛ: ВЫБОР ПРИОРИТЕТА
        </Text>
        <TouchableOpacity onPress={handleClose} style={styles.iconBtn}>
          <X size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={[styles.titleDisplay, { borderColor: theme.colors.borderMain, backgroundColor: theme.colors.surfaceCard + "50" }]}>
          <Text style={[styles.titleText, { color: theme.colors.textPure }]} numberOfLines={1}>
            {title || "Без названия"}
          </Text>
        </View>

        <Text style={[styles.matrixLabel, { color: theme.colors.textPure }]}>
          ВЫБЕРИТЕ ПРИОРИТЕТ ЗАДАЧИ
        </Text>

        <View style={styles.grid}>
          <TouchableOpacity style={[styles.quadrant, { borderColor: "#ff4444" }]} activeOpacity={0.7} onPress={() => handleSelectPriority("p4")}>
            <View style={styles.bgIcon}><Flame size={64} color="#ff4444" opacity={0.1} /></View>
            <Text style={[styles.quadrantTitle, { color: "#ff4444" }]}>DO FIRST</Text>
            <Text style={[styles.quadrantDesc, { color: theme.colors.textPure }]}>ВАЖНОЕ{"\n"}И СРОЧНОЕ</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.quadrant, { borderColor: "#ffaa00" }]} activeOpacity={0.7} onPress={() => handleSelectPriority("p3")}>
            <View style={styles.bgIcon}><CalendarDays size={64} color="#ffaa00" opacity={0.1} /></View>
            <Text style={[styles.quadrantTitle, { color: "#ffaa00" }]}>DO SECOND</Text>
            <Text style={[styles.quadrantDesc, { color: theme.colors.textPure }]}>ВАЖНОЕ,{"\n"}НЕ СРОЧНОЕ</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.quadrant, { borderColor: "#ffcc00" }]} activeOpacity={0.7} onPress={() => handleSelectPriority("p2")}>
            <View style={styles.bgIcon}><Users size={64} color="#ffcc00" opacity={0.1} /></View>
            <Text style={[styles.quadrantTitle, { color: "#ffcc00" }]}>DO THIRD</Text>
            <Text style={[styles.quadrantDesc, { color: theme.colors.textPure }]}>СРОЧНОЕ,{"\n"}НЕ ВАЖНОЕ</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.quadrant, { borderColor: "#00cc66" }]} activeOpacity={0.7} onPress={() => handleSelectPriority("p1")}>
            <View style={styles.bgIcon}><MoreHorizontal size={64} color="#00cc66" opacity={0.1} /></View>
            <Text style={[styles.quadrantTitle, { color: "#00cc66" }]}>DO FOURTH</Text>
            <Text style={[styles.quadrantDesc, { color: theme.colors.textPure }]}>НЕ ВАЖНОЕ,{"\n"}НЕ СРОЧНОЕ</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 60, paddingHorizontal: 20, paddingBottom: 20 },
  headerTitle: { fontSize: 12, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace" },
  iconBtn: { padding: 4 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },
  titleDisplay: { paddingVertical: 16, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, marginBottom: 40, alignItems: "center" },
  titleText: { fontSize: 14, fontWeight: "500" },
  matrixLabel: { fontSize: 12, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace", textAlign: "center", marginBottom: 24, textTransform: "uppercase" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 16 },
  quadrant: { width: (width - 40 - 16) / 2, aspectRatio: 1.1, borderRadius: 20, borderWidth: 2, padding: 16, overflow: "hidden", justifyContent: "center", alignItems: "center" },
  bgIcon: { position: "absolute", bottom: -10, right: -10 },
  quadrantTitle: { fontSize: 14, fontWeight: "bold", letterSpacing: 1, marginBottom: 12, fontFamily: "monospace" },
  quadrantDesc: { fontSize: 13, fontWeight: "bold", textAlign: "center", lineHeight: 20 },
});
