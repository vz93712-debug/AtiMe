import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  X,
  Users,
  Target,
  ArrowRight,
  Inbox,
  CalendarDays,
  Calendar,
  ChevronUp,
  ChevronDown,
  AlignLeft,
  Trash2,
  ListTree,
  UserPlus,
  CheckSquare,
  Square,
} from "lucide-react-native";

import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import Task from "../../database/models/Task";
import Goal from "../../database/models/Goal";
import Stage from "../../database/models/Stage";
import User from "../../database/models/User";
import * as Crypto from "expo-crypto";

import { useThemeStore } from "../../store/themeStore";
import { useWizardStore } from "../../store/wizardStore";
import { useAuthStore } from "../../store/authStore";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

export const generateCronString = (type: string, routineDays: string[]) => {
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

// Функция генерации UUID
const generateGroupUuid = () =>
  `group-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 9)}`;

const GoalPickerList = ({ goals, selectedGoalId, onSelect, theme }: any) => {
  if (goals.length === 0) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 32 }}>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontFamily: "monospace",
            fontSize: 11,
          }}
        >
          НЕТ АКТИВНЫХ ЦЕЛЕЙ
        </Text>
      </View>
    );
  }
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 24, gap: 12 }}
    >
      {goals.map((g: Goal) => {
        const isSelected = selectedGoalId === g.id;
        return (
          <TouchableOpacity
            key={g.id}
            style={[
              styles.btnSecondary,
              {
                backgroundColor: isSelected
                  ? theme.colors.accentPrimary + "15"
                  : theme.colors.surfaceCard,
                borderColor: isSelected
                  ? theme.colors.accentPrimary
                  : theme.colors.borderMain,
              },
            ]}
            onPress={() => onSelect(g)}
          >
            <Target
              size={18}
              color={
                isSelected
                  ? theme.colors.accentPrimary
                  : theme.colors.textSecondary
              }
            />
            <Text
              style={{
                color: isSelected
                  ? theme.colors.accentPrimary
                  : theme.colors.textPure,
                fontWeight: "bold",
                flex: 1,
                marginLeft: 12,
              }}
            >
              {g.text}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const EnhancedGoalPicker = withObservables([], () => ({
  goals: database
    .get<Goal>("goals")
    .query(Q.where("is_completed", false))
    .observe(),
}))(GoalPickerList as any);

const StagePickerList = ({ stages, selectedStageId, onSelect, theme }: any) => {
  if (stages.length === 0) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 32 }}>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontFamily: "monospace",
            fontSize: 11,
          }}
        >
          В ЭТОЙ ЦЕЛИ НЕТ ЭТАПОВ
        </Text>
      </View>
    );
  }
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 24, gap: 12 }}
    >
      {stages
        .sort((a: Stage, b: Stage) => (a.order || 0) - (b.order || 0))
        .map((s: Stage) => {
          const isSelected = selectedStageId === s.id;
          return (
            <TouchableOpacity
              key={s.id}
              style={[
                styles.btnSecondary,
                {
                  backgroundColor: isSelected
                    ? theme.colors.p3 + "15"
                    : theme.colors.surfaceCard,
                  borderColor: isSelected
                    ? theme.colors.p3
                    : theme.colors.borderMain,
                },
              ]}
              onPress={() => onSelect(s)}
            >
              <ListTree
                size={18}
                color={
                  isSelected ? theme.colors.p3 : theme.colors.textSecondary
                }
              />
              <Text
                style={{
                  color: isSelected ? theme.colors.p3 : theme.colors.textPure,
                  fontWeight: "bold",
                  flex: 1,
                  marginLeft: 12,
                }}
              >
                {s.text}
              </Text>
            </TouchableOpacity>
          );
        })}
    </ScrollView>
  );
};

const EnhancedStagePicker = withObservables(
  ["goalId"],
  ({ goalId }: { goalId: string }) => ({
    stages: database
      .get<Stage>("stages")
      .query(Q.where("goal_id", goalId))
      .observe(),
  })
)(StagePickerList as any);

const FriendPickerList = ({ users, selectedUserIds, onToggle, theme }: any) => {
  if (users.length === 0) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 32 }}>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontFamily: "monospace",
            fontSize: 11,
          }}
        >
          НЕТ ДОСТУПНЫХ ДРУЗЕЙ
        </Text>
      </View>
    );
  }
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 24, gap: 12 }}
    >
      {users.map((u: User) => {
        const isSelected = selectedUserIds.includes(u.id);
        return (
          <TouchableOpacity
            key={u.id}
            style={[
              styles.btnSecondary,
              {
                backgroundColor: isSelected
                  ? theme.colors.p4 + "15"
                  : theme.colors.surfaceCard,
                borderColor: isSelected
                  ? theme.colors.p4
                  : theme.colors.borderMain,
              },
            ]}
            onPress={() => onToggle(u)}
          >
            {isSelected ? (
              <CheckSquare size={18} color={theme.colors.p4} />
            ) : (
              <Square size={18} color={theme.colors.textSecondary} />
            )}
            <Text
              style={{
                color: isSelected ? theme.colors.p4 : theme.colors.textPure,
                fontWeight: "bold",
                flex: 1,
                marginLeft: 12,
              }}
            >
              {u.username}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const EnhancedFriendPicker = withObservables(["currentUserId"], ({ currentUserId }: any) => ({
  users: database
    .get<User>("users")
    .query(Q.where("id", Q.notEq(currentUserId))) // 🔥 Исключаем самого себя
    .observe(),
}))(FriendPickerList as any);

export default function WizardIndexScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || "u1";

  const {
    type,
    title,
    description,
    routineDays,
    deadline,
    editingTaskId,
    goalId,
    goalTitle,
    stageId,
    stageTitle,
    setField,
    resetWizard,
    toggleRoutineDay,
  } = useWizardStore();

  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);

  const toggleAssignee = (u: User) => {
    setAssigneeIds((prev) =>
      prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]
    );
  };

  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [isDeadlineModalOpen, setIsDeadlineModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isStageModalOpen, setIsStageModalOpen] = useState(false);
  const [isFriendModalOpen, setIsFriendModalOpen] = useState(false);

  const [tempDeadDate, setTempDeadDate] = useState<Date>(
    new Date(new Date().setDate(new Date().getDate() + 1))
  );
  const [tempDeadHours, setTempDeadHours] = useState(18);
  const [tempDeadMins, setTempDeadMins] = useState(0);

  const availableDates = useMemo(() => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, []);

  const handleClose = () => {
    resetWizard();
    router.navigate("/(tabs)");
  };

  const handleProceed = () => {
    if (!title.trim()) return;
    setField("assigneeId" as any, assigneeIds as any);
    setIsDispatchModalOpen(true);
  };

  const handlePlanNow = () => {
    setIsDispatchModalOpen(false);
    router.push("/wizard/step1");
  };

  const handleSendToInbox = async () => {
    if (!title.trim()) return;
    const cronString = generateCronString(type, routineDays);

    // 🔥 Правильная генерация валидного UUID v4
    const generateGroupUuid = () => {
      return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0,
          v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
    };

    await database.write(async () => {
      const tasks = database.get<Task>("tasks");
      if (editingTaskId) {
        const task = await tasks.find(editingTaskId);
        await task.update((t) => {
          t.text = title;
          t.description = description;
          t.cron = cronString;
          t.isDeadline = !!deadline;
          t.datetime = deadline || null;
          t.timeZone = null;
          t.goalId = goalId || null;
          t.stageId = stageId || null;
        });
      } else {
        // Общий идентификатор связывает копии задачи у друзей (Синдикат)
        const groupId = assigneeIds.length > 0 ? Crypto.randomUUID() : null;

        // 1. Создаем задачу для себя
        await tasks.create((t) => {
          t.text = title;
          t.description = description;
          t.status = "in_progress";
          t.ownerId = currentUserId;
          t.isMaterial = false;
          t.cron = cronString;
          t.isDeadline = !!deadline;
          t.datetime = deadline || null;
          t.quadrant = 4;
          t.timeZone = null;
          t.goalId = goalId || null;
          t.stageId = stageId || null;
          t.groupId = groupId; // 🔥 ИСПОЛЬЗУЕМ groupId
        });

        // 2. Создаем задачи для друзей (Синдикат)
        for (const friendId of assigneeIds) {
          await tasks.create((t) => {
            t.text = title;
            t.description = description;
            t.status = "in_progress";
            t.ownerId = friendId;
            t.isMaterial = false;
            t.cron = cronString;
            t.isDeadline = !!deadline;
            t.datetime = deadline || null;
            t.quadrant = 4;
            t.timeZone = null;
            t.goalId = goalId || null;
            t.stageId = stageId || null;
            t.groupId = groupId; // 🔥 ТА ЖЕ САМАЯ СКРЕПКА
          });
        }
      }
    });

    setIsDispatchModalOpen(false);
    resetWizard();
    router.replace("/(tabs)/inbox");
  };

  const saveDeadline = () => {
    const finalDate = new Date(tempDeadDate);
    finalDate.setHours(tempDeadHours, tempDeadMins, 0, 0);
    setField("deadline", finalDate);
    setIsDeadlineModalOpen(false);
  };

  const changeTime = (timeType: "h" | "m", dir: number) => {
    if (timeType === "h") setTempDeadHours((prev) => (prev + dir + 24) % 24);
    if (timeType === "m") setTempDeadMins((prev) => (prev + dir * 5 + 60) % 60);
  };

  const formatDeadlineText = () => {
    if (!deadline) return "OPTIONAL";
    return `DEADLINE: ${deadline
      .toLocaleDateString("en-US", { day: "numeric", month: "short" })
      .toUpperCase()}, ${deadline.getHours().toString().padStart(2, "0")}:${deadline.getMinutes().toString().padStart(2, "0")}`;
  };

  return (
    <>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={[styles.container, { backgroundColor: theme.colors.background }]}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <ArrowLeft size={24} color={theme.colors.textPure} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
            INPUT PROTOCOL
          </Text>
          <TouchableOpacity onPress={handleClose} style={styles.iconBtn}>
            <X size={24} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.toggleContainer, { borderColor: theme.colors.borderMain }]}>
            <TouchableOpacity
              style={[styles.toggleBtn, type === "task" && { backgroundColor: theme.colors.accentPrimary }]}
              onPress={() => setField("type", "task")}
              activeOpacity={0.8}
            >
              <Text style={[styles.toggleText, { color: type === "task" ? "#141218" : theme.colors.textSecondary }]}>
                TASK
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, type === "routine" && { backgroundColor: theme.colors.accentPrimary }]}
              onPress={() => setField("type", "routine")}
              activeOpacity={0.8}
            >
              <Text style={[styles.toggleText, { color: type === "routine" ? "#141218" : theme.colors.textSecondary }]}>
                ROUTINE
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.card, { borderColor: theme.colors.borderMain, marginBottom: 12 }]}>
            <Text style={[styles.cardLabel, { color: theme.colors.textPure }]}>
              {type === "task" ? "NEW TASK TITLE" : "NEW ROUTINE TITLE"}
            </Text>
            <TextInput
              style={[styles.input, { color: theme.colors.textPure }]}
              placeholder={type === "task" ? "Название новой задачи..." : "Название новой привычки..."}
              placeholderTextColor={theme.colors.textSecondary}
              value={title}
              onChangeText={(val) => setField("title", val)}
              multiline
              textAlignVertical="top"
              autoCorrect={false}
            />
          </View>

          <View style={[styles.card, { borderColor: theme.colors.borderMain, paddingTop: 16, paddingBottom: 16 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
              <AlignLeft size={14} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
              <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, marginBottom: 0 }]}>
                DESCRIPTION // NOTES
              </Text>
            </View>
            <TextInput
              style={[styles.inputDesc, { color: theme.colors.textPure }]}
              placeholder="Добавить описание, заметки или ссылки..."
              placeholderTextColor={theme.colors.borderLight}
              value={description}
              onChangeText={(val) => setField("description", val)}
              multiline
              textAlignVertical="top"
              autoCorrect={false}
            />
          </View>

          {type === "task" ? (
            <>
              <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, marginTop: 16, marginBottom: 8, paddingHorizontal: 4 }]}>
                PARAMETERS
              </Text>

              <TouchableOpacity
                style={[styles.deadlineBtn, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain, marginBottom: 16 }]}
                onPress={() => setIsDeadlineModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={[styles.deadlineIconBox, { borderColor: theme.colors.textSecondary }]}>
                  <Calendar size={18} color={deadline ? theme.colors.accentPrimary : theme.colors.textPure} />
                </View>
                <View style={styles.metaInfo}>
                  <Text style={[styles.metaTitle, { color: deadline ? theme.colors.accentPrimary : theme.colors.textPure }]}>
                    Установить дедлайн
                  </Text>
                  <Text style={[styles.metaSub, { color: theme.colors.textSecondary }]}>
                    {formatDeadlineText()}
                  </Text>
                </View>
                <ArrowRight size={16} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </>
          ) : (
            <View style={[styles.card, { borderColor: theme.colors.borderMain, marginTop: 12, marginBottom: 16 }]}>
              <Text style={[styles.cardLabel, { color: theme.colors.textPure }]}>
                FREQUENCY
              </Text>
              <View style={styles.daysRow}>
                {DAYS.map((day, idx) => {
                  const isActive = routineDays.includes(`${day}-${idx}`);
                  return (
                    <TouchableOpacity
                      key={`${day}-${idx}`}
                      onPress={() => toggleRoutineDay(`${day}-${idx}`)}
                      style={[
                        styles.dayCircle,
                        {
                          borderColor: theme.colors.borderLight,
                          backgroundColor: isActive ? theme.colors.accentPrimary : "transparent",
                        },
                      ]}
                    >
                      <Text style={{ color: isActive ? "#141218" : theme.colors.textPure, fontWeight: "bold", fontSize: 12 }}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <View style={[styles.card, { borderColor: theme.colors.borderMain }]}>
            <Text style={[styles.cardLabel, { color: theme.colors.textPure }]}>
              METADATA // NETWORK
            </Text>

            <TouchableOpacity
              style={[
                styles.metaBtn,
                {
                  borderColor: type === "routine" ? "transparent" : theme.colors.borderLight,
                  paddingBottom: type === "routine" ? 0 : 16,
                  marginBottom: type === "routine" ? 0 : 16,
                },
              ]}
              activeOpacity={0.7}
              onPress={() => setIsFriendModalOpen(true)}
            >
              <View style={styles.metaIconBox}>
                <UserPlus size={20} color={theme.colors.p4} />
              </View>
              <View style={styles.metaInfo}>
                <Text style={[styles.metaTitle, { color: theme.colors.p4 }]}>
                  {assigneeIds.length > 0 ? `Друзей подключено: ${assigneeIds.length}` : "Подключить друзей"}
                </Text>
                <Text style={[styles.metaSub, { color: theme.colors.textSecondary }]}>
                  {assigneeIds.length > 0 ? "СИНДИКАТ (СОВМЕСТНО)" : "ДЛЯ ЛИЧНОГО ВЫПОЛНЕНИЯ"}
                </Text>
              </View>
              <ArrowRight size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>

            {type === "task" && (
              <>
                <TouchableOpacity
                  style={[
                    styles.metaBtn,
                    {
                      borderColor: goalId ? theme.colors.borderLight : "transparent",
                      paddingBottom: goalId ? 16 : 0,
                      marginBottom: goalId ? 16 : 0,
                    },
                  ]}
                  activeOpacity={0.7}
                  onPress={() => setIsGoalModalOpen(true)}
                >
                  <View style={styles.metaIconBox}>
                    <Target size={20} color={theme.colors.p2} />
                  </View>
                  <View style={styles.metaInfo}>
                    <Text style={[styles.metaTitle, { color: theme.colors.p2 }]}>
                      {goalId ? goalTitle : "Привязать к Цели"}
                    </Text>
                    <Text style={[styles.metaSub, { color: theme.colors.textSecondary }]}>
                      {goalId ? "ПРИВЯЗАНО К ЦЕЛИ" : "НЕОБЯЗАТЕЛЬНО"}
                    </Text>
                  </View>
                  <ArrowRight size={16} color={theme.colors.textSecondary} />
                </TouchableOpacity>

                {goalId && (
                  <TouchableOpacity
                    style={[
                      styles.metaBtn,
                      {
                        borderColor: "transparent",
                        paddingBottom: 0,
                        marginBottom: 0,
                      },
                    ]}
                    activeOpacity={0.7}
                    onPress={() => setIsStageModalOpen(true)}
                  >
                    <View style={styles.metaIconBox}>
                      <ListTree size={20} color={theme.colors.p3} />
                    </View>
                    <View style={styles.metaInfo}>
                      <Text style={[styles.metaTitle, { color: theme.colors.p3 }]}>
                        {stageId ? stageTitle : "Выбрать этап"}
                      </Text>
                      <Text style={[styles.metaSub, { color: theme.colors.textSecondary }]}>
                        {stageId ? "ПРИВЯЗАНО К ЭТАПУ" : "ОБЩАЯ ЗАДАЧА (БЕЗ ЭТАПА)"}
                      </Text>
                    </View>
                    <ArrowRight size={16} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.mainBtn, { backgroundColor: theme.colors.accentPrimary, opacity: title.trim() ? 1 : 0.5 }]}
            disabled={!title.trim()}
            onPress={handleProceed}
          >
            <Text style={[styles.mainBtnText, { color: "#141218" }]}>ПРОДОЛЖИТЬ</Text>
            <ArrowRight size={20} color="#141218" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={isDeadlineModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsDeadlineModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsDeadlineModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>SET DEADLINE</Text>
              <TouchableOpacity onPress={() => setIsDeadlineModalOpen(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, marginBottom: 12, textAlign: "center" }]}>ВЫБОР ДАТЫ</Text>
            <View style={styles.ribbonContainer}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
                {availableDates.map((d, index) => {
                  const isSelected = tempDeadDate.toDateString() === d.toDateString();
                  const dayName = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
                  const dayNum = d.getDate().toString().padStart(2, "0");
                  return (
                    <TouchableOpacity
                      key={index}
                      onPress={() => setTempDeadDate(d)}
                      style={[
                        styles.dateCard,
                        {
                          backgroundColor: isSelected ? theme.colors.accentPrimary : theme.colors.surfaceCard,
                          borderColor: isSelected ? theme.colors.accentPrimary : theme.colors.borderLight,
                        },
                      ]}
                    >
                      <Text style={[styles.dayName, { color: isSelected ? "#141218" : theme.colors.textSecondary }]}>{dayName}</Text>
                      <Text style={[styles.dayNum, { color: isSelected ? "#141218" : theme.colors.textPure }]}>{dayNum}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
            <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, marginTop: 24, textAlign: "center" }]}>ВЫБОР ВРЕМЕНИ</Text>
            <View style={styles.timeSection}>
              <View style={styles.timeColumn}>
                <TouchableOpacity onPress={() => changeTime("h", 1)} style={styles.timeControlBtn}>
                  <ChevronUp size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
                <Text style={[styles.timeDigits, { color: theme.colors.textPure }]}>{tempDeadHours.toString().padStart(2, "0")}</Text>
                <TouchableOpacity onPress={() => changeTime("h", -1)} style={styles.timeControlBtn}>
                  <ChevronDown size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.timeColon, { color: theme.colors.textSecondary }]}>:</Text>
              <View style={styles.timeColumn}>
                <TouchableOpacity onPress={() => changeTime("m", 1)} style={styles.timeControlBtn}>
                  <ChevronUp size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
                <Text style={[styles.timeDigits, { color: theme.colors.textPure }]}>{tempDeadMins.toString().padStart(2, "0")}</Text>
                <TouchableOpacity onPress={() => changeTime("m", -1)} style={styles.timeControlBtn}>
                  <ChevronDown size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
              {deadline && (
                <TouchableOpacity
                  style={[styles.mainBtn, { flex: 0.4, backgroundColor: theme.colors.surfaceCard, borderWidth: 1, borderColor: theme.colors.borderMain }]}
                  onPress={() => {
                    setField("deadline", null);
                    setIsDeadlineModalOpen(false);
                  }}
                >
                  <Text style={{ color: theme.colors.p4, fontWeight: "bold", letterSpacing: 1 }}>СБРОС</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={[styles.mainBtn, { flex: 1, backgroundColor: theme.colors.accentPrimary }]} onPress={saveDeadline}>
                <Text style={{ color: "#141218", fontWeight: "bold", letterSpacing: 1 }}>СОХРАНИТЬ</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={isGoalModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsGoalModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsGoalModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background, maxHeight: "80%" }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>SELECT TARGET GOAL</Text>
              <TouchableOpacity onPress={() => setIsGoalModalOpen(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <EnhancedGoalPicker
              theme={theme}
              selectedGoalId={goalId}
              onSelect={(g: Goal) => {
                setField("goalId", g.id);
                setField("goalTitle", g.text);
                setField("stageId", null);
                setField("stageTitle", null);
                setIsGoalModalOpen(false);
              }}
            />
            {goalId && (
              <TouchableOpacity
                style={[styles.btnDanger, { backgroundColor: theme.colors.p4 + "15", borderColor: theme.colors.p4 + "50", marginTop: 16 }]}
                onPress={() => {
                  setField("goalId", null);
                  setField("goalTitle", null);
                  setField("stageId", null);
                  setField("stageTitle", null);
                  setIsGoalModalOpen(false);
                }}
              >
                <Trash2 size={20} color={theme.colors.p4} />
                <Text style={{ color: theme.colors.p4, fontWeight: "bold" }}>ОТВЯЗАТЬ ОТ ЦЕЛИ</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {goalId && (
        <Modal visible={isStageModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsStageModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsStageModalOpen(false)} />
            <View style={[styles.modalSheet, { backgroundColor: theme.colors.background, maxHeight: "80%" }]}>
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>SELECT STAGE</Text>
                <TouchableOpacity onPress={() => setIsStageModalOpen(false)}>
                  <X size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <EnhancedStagePicker
                theme={theme}
                goalId={goalId}
                selectedStageId={stageId}
                onSelect={(s: Stage) => {
                  setField("stageId", s.id);
                  setField("stageTitle", s.text);
                  setIsStageModalOpen(false);
                }}
              />
              {stageId && (
                <TouchableOpacity
                  style={[styles.btnDanger, { backgroundColor: theme.colors.p4 + "15", borderColor: theme.colors.p4 + "50", marginTop: 16 }]}
                  onPress={() => {
                    setField("stageId", null);
                    setField("stageTitle", null);
                    setIsStageModalOpen(false);
                  }}
                >
                  <Trash2 size={20} color={theme.colors.p4} />
                  <Text style={{ color: theme.colors.p4, fontWeight: "bold" }}>СДЕЛАТЬ ОБЩЕЙ ЗАДАЧЕЙ</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Modal>
      )}

      <Modal visible={isFriendModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsFriendModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsFriendModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background, maxHeight: "80%" }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>СИНДИКАТ // КОМАНДА</Text>
              <TouchableOpacity onPress={() => setIsFriendModalOpen(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <EnhancedFriendPicker theme={theme} selectedUserIds={assigneeIds} onToggle={toggleAssignee} currentUserId={currentUserId}/>
            <TouchableOpacity style={[styles.mainBtn, { backgroundColor: theme.colors.accentPrimary, marginTop: 16 }]} onPress={() => setIsFriendModalOpen(false)}>
              <Text style={{ color: "#141218", fontWeight: "bold" }}>ГОТОВО ({assigneeIds.length})</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={isDispatchModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsDispatchModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsDispatchModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.surfaceCard }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>DISPATCH OPTIONS</Text>
              <TouchableOpacity onPress={() => setIsDispatchModalOpen(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={{ gap: 16 }}>
              <TouchableOpacity style={[styles.dispatchBtn, { backgroundColor: theme.colors.accentPrimary }]} onPress={handlePlanNow} activeOpacity={0.8}>
                <CalendarDays size={24} color="#141218" />
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Text style={{ color: "#141218", fontSize: 16, fontWeight: "bold" }}>ЗАПЛАНИРОВАТЬ</Text>
                  <Text style={{ color: "#141218", opacity: 0.7, fontSize: 11, fontWeight: "bold" }}>ПЕРЕЙТИ К ВЫБОРУ ЗОНЫ И ДАТЫ</Text>
                </View>
                <ArrowRight size={20} color="#141218" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dispatchBtn, { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.borderMain }]} onPress={handleSendToInbox} activeOpacity={0.8}>
                <Inbox size={24} color={theme.colors.textPure} />
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Text style={{ color: theme.colors.textPure, fontSize: 16, fontWeight: "bold" }}>ОТЛОЖИТЬ В ИНБОКС</Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11, fontWeight: "bold" }}>ОСТАВИТЬ КАК UNSORTED ДАННЫЕ</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  iconBtn: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  toggleContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
    height: 48,
  },
  toggleBtn: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
  },
  cardLabel: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
    textTransform: "uppercase",
    marginBottom: 20,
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
    minHeight: 60,
    fontFamily: Platform.OS === "ios" ? "System" : "Roboto",
  },
  metaBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    paddingBottom: 16,
    marginBottom: 16,
  },
  metaIconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "#ffffff08",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  metaInfo: {
    flex: 1,
  },
  metaTitle: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 4,
  },
  metaSub: {
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  daysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 16,
  },
  mainBtn: {
    flexDirection: "row",
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  mainBtnText: {
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  deadlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  deadlineIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    elevation: 10,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  sheetTitle: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 2,
  },
  dispatchBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
  },
  ribbonContainer: {
    height: 90,
    marginBottom: 16,
    marginHorizontal: -20,
  },
  dateCard: {
    width: 70,
    height: 85,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  dayName: {
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 6,
    letterSpacing: 1,
  },
  dayNum: {
    fontSize: 24,
    fontWeight: "bold",
  },
  timeSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  timeColumn: {
    alignItems: "center",
  },
  timeControlBtn: {
    padding: 12,
  },
  timeDigits: {
    fontSize: 48,
    fontWeight: "bold",
    fontFamily: "monospace",
  },
  timeColon: {
    fontSize: 40,
    fontWeight: "bold",
    fontFamily: "monospace",
    marginHorizontal: 12,
    paddingBottom: 8,
  },
  btnSecondary: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  btnDanger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
});
