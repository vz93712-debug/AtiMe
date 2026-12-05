import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Modal,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { CheckCircle2 } from "lucide-react-native";

// WATERMELON DB
import { database } from "../database";
import Task from "../database/models/Task";
import HabitExecution from "../database/models/HabitExecution";
import { Q } from "@nozbe/watermelondb";

import { useThemeStore } from "../store/themeStore";

export default function FocusTimerScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  const { taskTitle, taskId, blockId, itemType } = useLocalSearchParams<{
    taskTitle: string;
    taskId: string;
    blockId: string;
    itemType: string;
  }>();

  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);

  useEffect(() => {
    const enableKeepAwake = async () => {
      try {
        await activateKeepAwakeAsync();
      } catch (_error) {
        console.log("Keep Awake не поддерживается, игнорируем.");
      }
    };

    enableKeepAwake();

    return () => {
      try {
        deactivateKeepAwake();
      } catch (_error) {}
    };
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const adjustTime = (minutes: number) => {
    if (!isActive) setTimeLeft((prev) => Math.max(0, prev + minutes * 60));
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (isActive && timeLeft === 0) {
      setIsActive(false);
      setShowFinishModal(true);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft]);

  const handleMainAction = () => {
    if (isActive) setIsActive(false);
    else if (timeLeft === 0) router.back();
    else setIsActive(true);
  };

  // ФУНДАМЕНТАЛЬНЫЙ ФИКС: СОХРАНЕНИЕ В БАЗУ ДАННЫХ
  const handleTaskDone = async () => {
    if (taskId && itemType) {
      try {
        await database.write(async () => {
          if (itemType === "routine") {
            // ЛОГИКА ПРИВЫЧКИ
            const targetDate = new Date();
            targetDate.setHours(0, 0, 0, 0);

            const existingExec = await database
              .get<HabitExecution>("habit_executions")
              .query(
                Q.where("task_id", taskId),
                Q.where("execution_date", targetDate.getTime()),
              )
              .fetch();

            if (existingExec.length > 0) {
              await existingExec[0].update((e) => (e.status = "done"));
            } else {
              await database
                .get<HabitExecution>("habit_executions")
                .create((e) => {
                  e.taskId = taskId;
                  e.executionDate = targetDate;
                  e.status = "done";
                });
            }
          } else {
            // ЛОГИКА ОБЫЧНОЙ ЗАДАЧИ
            const task = await database.get<Task>("tasks").find(taskId);
            await task.update((t: Task) => (t.status = "completed"));
          }
        });
      } catch (error) {
        console.error("Ошибка при завершении задачи из таймера:", error);
      }
    }

    setShowFinishModal(false);
    router.back();
  };

  const handleTaskNotDone = () => {
    setShowFinishModal(false);
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor: "#141218" }]}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={[styles.topLabel, { color: theme.colors.textSecondary }]}>
          DEEP WORK SESSION
        </Text>
      </View>

      <View style={styles.centerBox}>
        <Text
          style={[
            styles.currentTaskLabel,
            { color: theme.colors.textSecondary },
          ]}
        >
          CURRENT TASK
        </Text>
        <Text style={[styles.taskTitle, { color: theme.colors.textPure }]}>
          {taskTitle || "Анализ архитектуры системы"}
        </Text>

        <TouchableOpacity
          style={[
            styles.timerCircle,
            { borderColor: theme.colors.textSecondary },
          ]}
          activeOpacity={0.8}
          onPress={handleMainAction}
        >
          <Text
            style={[styles.timerText, { color: theme.colors.accentPrimary }]}
          >
            {formatTime(timeLeft)}
          </Text>
          <Text
            style={[styles.statusText, { color: theme.colors.textSecondary }]}
          >
            {isActive ? "TAP TO PAUSE" : "TAP TO START"}
          </Text>
        </TouchableOpacity>

        {!isActive && (
          <View style={styles.adjustPanel}>
            <TouchableOpacity
              style={[
                styles.adjustBtn,
                { borderColor: theme.colors.borderMain },
              ]}
              onPress={() => adjustTime(-5)}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontWeight: "bold",
                }}
              >
                - 5 MIN
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.adjustBtn,
                { borderColor: theme.colors.borderMain },
              ]}
              onPress={() => adjustTime(5)}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontWeight: "bold",
                }}
              >
                + 5 MIN
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.stopBtn, { borderColor: theme.colors.borderMain }]}
          onPress={() => {
            setIsActive(false);
            router.back();
          }}
        >
          <Text
            style={[styles.stopBtnText, { color: theme.colors.textSecondary }]}
          >
            GIVE UP / STOP
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showFinishModal} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalBox,
              {
                backgroundColor: theme.colors.surfaceCard,
                borderColor: theme.colors.borderMain,
              },
            ]}
          >
            <View style={{ alignItems: "center", marginBottom: 24 }}>
              <CheckCircle2
                size={48}
                color={theme.colors.accentPrimary}
                style={{ marginBottom: 16 }}
              />
              <Text
                style={{
                  color: theme.colors.textPure,
                  fontSize: 18,
                  fontWeight: "bold",
                  marginBottom: 8,
                }}
              >
                Время вышло!
              </Text>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  textAlign: "center",
                  fontSize: 14,
                }}
              >
                Удалось ли полностью завершить текущую задачу?
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.doneBtn,
                { backgroundColor: theme.colors.accentPrimary },
              ]}
              onPress={handleTaskDone}
            >
              <Text
                style={{
                  color: "#141218",
                  fontWeight: "bold",
                  letterSpacing: 1,
                }}
              >
                ДА, ВЫПОЛНЕНА
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.notDoneBtn,
                { borderColor: theme.colors.borderMain },
              ]}
              onPress={handleTaskNotDone}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontWeight: "bold",
                  letterSpacing: 1,
                }}
              >
                НЕТ, ОСТАВИТЬ В СПИСКЕ
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  header: { paddingTop: 60, alignItems: "center" },
  topLabel: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  centerBox: { alignItems: "center", flex: 1, justifyContent: "center" },
  currentTaskLabel: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 12,
  },
  taskTitle: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  timerCircle: {
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 2,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
  },
  timerText: {
    fontSize: 64,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 8,
  },
  statusText: { fontSize: 10, letterSpacing: 2, opacity: 0.5 },
  adjustPanel: { flexDirection: "row", gap: 16 },
  adjustBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
  },
  footer: { paddingBottom: 60 },
  stopBtn: {
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
  },
  stopBtnText: { fontSize: 12, fontWeight: "bold", letterSpacing: 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    width: "100%",
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    elevation: 10,
  },
  doneBtn: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  notDoneBtn: {
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
});
