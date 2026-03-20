import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  X as CloseIcon,
  Sparkles,
  FolderPlus,
  PlusSquare,
  Trash2,
  UserPlus,
  CheckSquare,
  Square,
} from "lucide-react-native";
import Animated, {
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import Goal from "../../database/models/Goal";
import Stage from "../../database/models/Stage";
import Task from "../../database/models/Task";
import GoalMember from "../../database/models/GoalMember";
import User from "../../database/models/User";

import { useThemeStore } from "../../store/themeStore";
import { useGoalWizardStore } from "../../store/goalWizardStore";
import { useAuthStore } from "../../store/authStore";

const API_URL = "http://89.150.35.170/api";

// --- КОМПОНЕНТЫ ВЫБОРА ДРУЗЕЙ ---
const FriendPickerList = ({ users, selectedUserIds, onToggle, theme }: any) => {
  if (users.length === 0)
    return (
      <View style={{ alignItems: "center", paddingVertical: 32 }}>
        <Text style={{ color: theme.colors.textSecondary }}>
          НЕТ ДОСТУПНЫХ ДРУЗЕЙ
        </Text>
      </View>
    );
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
    .query(Q.where("id", Q.notEq(currentUserId)))
    .observe(),
}))(FriendPickerList as any);

export default function GoalWizardStep2() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const { user, token } = useAuthStore();
  const currentUserId = (user as any)?.id || "u1";

  const {
    title,
    deadline,
    stages,
    setField,
    addStage,
    addTaskToStage,
    removeStage,
    removeTask,
    updateStageTitle,
    updateTaskTitle,
    resetWizard,
  } = useGoalWizardStore();

  const [isGenerating, setIsGenerating] = useState(false);
  const [isAddStageModalOpen, setIsAddStageModalOpen] = useState(false);
  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);
  const [isFriendModalOpen, setIsFriendModalOpen] = useState(false);
  const [newInputText, setNewInputText] = useState("");
  const [selectedStageIdForTask, setSelectedStageIdForTask] = useState<string | null>(null);

  // Локальный стейт для выбранных друзей
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);

  const pulse1 = useSharedValue(0.3);
  const pulse2 = useSharedValue(0.3);
  const pulse3 = useSharedValue(0.3);

  useEffect(() => {
    if (isGenerating) {
      pulse1.value = withRepeat(withSequence(withTiming(1, { duration: 600 }), withTiming(0.3, { duration: 600 })), -1);
      pulse2.value = withDelay(300, withRepeat(withSequence(withTiming(1, { duration: 600 }), withTiming(0.3, { duration: 600 })), -1));
      pulse3.value = withDelay(600, withRepeat(withSequence(withTiming(1, { duration: 600 }), withTiming(0.3, { duration: 600 })), -1));
    }
  }, [isGenerating, pulse1, pulse2, pulse3]);

  const handleClose = () => {
    resetWizard();
    router.navigate("/(tabs)/goals");
  };

  const toggleAssignee = (u: User) => {
    setAssigneeIds((prev) =>
      prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]
    );
  };

  const handleSaveGoal = async () => {
    if (!title.trim()) return;

    try {
      await database.write(async () => {
        // 1. Создаем Цель
        const newGoal = await database.get<Goal>("goals").create((g) => {
          g.text = title;
          g.ownerId = currentUserId;
          g.isCompleted = false;
          if (deadline) g.datetime = deadline;
        });

        const batches: any[] = [];

        // 2. Создаем Участника (Себя как Владельца)
        batches.push(
          database.get<GoalMember>("goal_members").prepareCreate((m) => {
            m.goalId = newGoal.id;
            m.userId = currentUserId;
            m.role = "owner";
            m.joinedAt = new Date();
          })
        );

        // 3. Создаем Участников (Друзей)
                for (const friendId of assigneeIds) {
                  batches.push(
                    database.get<GoalMember>("goal_members").prepareCreate((m) => {
                      m.goalId = newGoal.id;
                      m.userId = friendId;
                      m.role = "editor"; // ✅ ИСПРАВЛЕНО НА ВАЛИДНОЕ ЗНАЧЕНИЕ
                      m.joinedAt = new Date();
                    })
                  );
                }

        // 4. Создаем Этапы и Задачи
        for (let i = 0; i < stages.length; i++) {
          const stageData = stages[i];

          const newStage = database.get<Stage>("stages").prepareCreate((s) => {
            s.goalId = newGoal.id;
            s.text = stageData.title;
            s.order = i;
            s.isCompleted = false;
          });

          batches.push(newStage);

          for (let j = 0; j < stageData.tasks.length; j++) {
            const taskData = stageData.tasks[j];

            const newTask = database.get<Task>("tasks").prepareCreate((t) => {
              t.text = taskData.title;
              t.description = null;
              t.status = "in_progress";
              t.ownerId = currentUserId;
              t.quadrant = 4;
              t.order = j;
              t.isMaterial = false;
              t.isDeadline = false;
              t.goalId = newGoal.id;
              t.stageId = newStage.id;
            });

            batches.push(newTask);
          }
        }

        if (batches.length > 0) {
          await database.batch(...batches);
        }
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      resetWizard();
      router.navigate("/(tabs)/goals");
    } catch (error) {
      console.error(error);
      Alert.alert("Ошибка", "Не удалось сохранить цель");
    }
  };

  const handleAutoDecompose = async () => {
    if (!title.trim() || !token) {
      Alert.alert("Ошибка", "Введите название цели перед генерацией (и убедитесь, что вы авторизованы).");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsGenerating(true);

    try {
      const response = await fetch(`${API_URL}/ai/decompose/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          goal: title,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ошибка сервера: ${errorText}`);
      }

      const data = await response.json();

      if (data.stages && Array.isArray(data.stages)) {
        const aiGeneratedStages = data.stages.map((stage: any, sIdx: number) => ({
          id: `s_ai_${sIdx}`,
          title: stage.title,
          tasks: stage.tasks.map((t: any, tIdx: number) => ({
            id: `t_ai_${sIdx}_${tIdx}`,
            title: t.text,
          })),
        }));

        setField("stages", aiGeneratedStages);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        throw new Error("Неверный формат ответа от AI");
      }
    } catch (error: any) {
      console.error("AI Decompose Error:", error);
      Alert.alert("Ошибка ИИ", "Не удалось разбить цель на этапы. Попробуйте вручную.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveNewStage = () => {
    if (!newInputText.trim()) return;
    addStage(newInputText);
    setNewInputText("");
    setIsAddStageModalOpen(false);
  };

  const handleSaveNewTask = () => {
    if (!newInputText.trim() || !selectedStageIdForTask) return;
    addTaskToStage(selectedStageIdForTask, newInputText);
    setNewInputText("");
    setIsAddTaskModalOpen(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          STRUCTURE // STEP 2/2
        </Text>
        <TouchableOpacity onPress={handleClose} style={styles.iconBtn}>
          <CloseIcon size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {isGenerating ? (
          <View style={styles.aiLoaderContainer}>
            <Animated.View style={[styles.glowCircle, { backgroundColor: theme.colors.accentPrimary, opacity: pulse1 }]} />
            <Animated.View style={[styles.glowCircleSmall, { backgroundColor: theme.colors.accentPrimary, opacity: pulse2 }]} />
            <Animated.View style={[styles.glowCircle, { backgroundColor: theme.colors.accentPrimary, opacity: pulse3 }]} />
            <Text style={[styles.aiLoadingText, { color: theme.colors.accentPrimary }]}>AI NEURAL ROUTING...</Text>
          </View>
        ) : (
          <TouchableOpacity style={[styles.aiBtn, { backgroundColor: theme.colors.accentPrimary }]} activeOpacity={0.8} onPress={handleAutoDecompose}>
            <Sparkles size={20} color="#141218" style={{ marginRight: 12 }} />
            <Text style={[styles.aiBtnText, { color: "#141218" }]}>AUTO-DECOMPOSE WITH AI</Text>
          </TouchableOpacity>
        )}

        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: theme.colors.borderMain }]} />
          <Text style={[styles.dividerText, { color: theme.colors.textSecondary }]}>OR MANAGE MANUALLY</Text>
          <View style={[styles.dividerLine, { backgroundColor: theme.colors.borderMain }]} />
        </View>

        {stages.length > 0 && (
          <View style={styles.draftContainer}>
            {stages.map((stage, sIdx) => (
              <View key={stage.id} style={[styles.draftStageBlock, { borderColor: theme.colors.borderMain }]}>
                <View style={styles.draftStageHeader}>
                  <Text style={[styles.stageIndexLabel, { color: theme.colors.textSecondary }]}>STAGE {sIdx + 1}:</Text>
                  <TextInput
                    style={[styles.draftStageTitleInput, { color: theme.colors.textPure }]}
                    value={stage.title}
                    onChangeText={(val) => updateStageTitle(stage.id, val)}
                    multiline
                  />
                  <TouchableOpacity onPress={() => removeStage(stage.id)} style={{ padding: 4 }}>
                    <Trash2 size={16} color={theme.colors.p4} />
                  </TouchableOpacity>
                </View>

                {stage.tasks.map((task) => (
                  <View key={task.id} style={[styles.draftTaskRow, { borderColor: theme.colors.borderLight }]}>
                    <View style={[styles.taskBullet, { backgroundColor: theme.colors.textSecondary }]} />
                    <TextInput
                      style={[styles.draftTaskTitleInput, { color: theme.colors.textSecondary }]}
                      value={task.title}
                      onChangeText={(val) => updateTaskTitle(stage.id, task.id, val)}
                      multiline
                    />
                    <TouchableOpacity onPress={() => removeTask(stage.id, task.id)} style={{ padding: 4 }}>
                      <CloseIcon size={16} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={[styles.manualBtn, { borderColor: theme.colors.borderMain }]} activeOpacity={0.7} onPress={() => { setNewInputText(""); setIsAddStageModalOpen(true); }}>
          <FolderPlus size={18} color={theme.colors.textSecondary} style={{ marginRight: 12 }} />
          <Text style={[styles.manualBtnText, { color: theme.colors.textSecondary }]}>ДОБАВИТЬ ЭТАП (STAGE)</Text>
        </TouchableOpacity>

        {stages.length > 0 && (
          <TouchableOpacity style={[styles.manualBtn, { borderColor: theme.colors.borderMain }]} activeOpacity={0.7} onPress={() => { setNewInputText(""); setSelectedStageIdForTask(stages[0].id); setIsAddTaskModalOpen(true); }}>
            <PlusSquare size={18} color={theme.colors.textSecondary} style={{ marginRight: 12 }} />
            <Text style={[styles.manualBtnText, { color: theme.colors.textSecondary }]}>ДОБАВИТЬ ЗАДАЧУ</Text>
          </TouchableOpacity>
        )}

        {/* БЛОК СИНДИКАТА */}
        <View style={{ marginTop: 24 }}>
          <Text style={[styles.dividerText, { color: theme.colors.textSecondary, marginBottom: 12, paddingHorizontal: 0 }]}>NETWORK // ACCESS</Text>
          <TouchableOpacity
            style={[styles.manualBtn, { borderColor: theme.colors.borderMain, justifyContent: 'flex-start', paddingHorizontal: 16 }]}
            activeOpacity={0.7}
            onPress={() => setIsFriendModalOpen(true)}
          >
            <UserPlus size={20} color={theme.colors.textSecondary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
                <Text style={{ color: theme.colors.textPure, fontSize: 13, fontWeight: "bold" }}>
                  {assigneeIds.length > 0 ? `ДРУЗЕЙ В ЦЕЛИ: ${assigneeIds.length}` : "ПРИГЛАСИТЬ ДРУЗЕЙ"}
                </Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 9, fontWeight: "bold", marginTop: 4, letterSpacing: 1 }}>
                  {assigneeIds.length > 0 ? "СИНДИКАТ (СОВМЕСТНО)" : "СОЛО ЦЕЛЬ"}
                </Text>
            </View>
          </TouchableOpacity>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}
          activeOpacity={0.7}
          onPress={handleSaveGoal}
        >
          <Text style={[styles.saveBtnText, { color: theme.colors.textPure }]}>
            {stages.length > 0 ? "SAVE STRUCTURED GOAL" : "SAVE GOAL (EMPTY STRUCTURE)"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Модалка добавления этапа */}
      <Modal visible={isAddStageModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsAddStageModalOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsAddStageModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.sheetTitle, { color: theme.colors.textPure, marginBottom: 16 }]}>НАЗВАНИЕ ЭТАПА</Text>
            <TextInput style={[styles.input, { color: theme.colors.textPure, borderColor: theme.colors.borderMain }]} placeholder="Например: Frontend Development..." placeholderTextColor={theme.colors.textSecondary} value={newInputText} onChangeText={setNewInputText} autoFocus />
            <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: theme.colors.accentPrimary }]} onPress={handleSaveNewStage}>
              <Text style={{ color: "#141218", fontWeight: "bold" }}>СОЗДАТЬ ЭТАП</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Модалка добавления задачи */}
      <Modal visible={isAddTaskModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsAddTaskModalOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsAddTaskModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.sheetTitle, { color: theme.colors.textPure, marginBottom: 16 }]}>ВЫБЕРИТЕ ЭТАП</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {stages.map((s) => (
                <TouchableOpacity key={s.id} onPress={() => setSelectedStageIdForTask(s.id)} style={[styles.stageSelectPill, { backgroundColor: selectedStageIdForTask === s.id ? theme.colors.accentPrimary : theme.colors.surfaceCard }]}>
                  <Text style={{ color: selectedStageIdForTask === s.id ? "#141218" : theme.colors.textSecondary, fontSize: 10, fontWeight: "bold" }}>{s.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={[styles.sheetTitle, { color: theme.colors.textPure, marginBottom: 16 }]}>НАЗВАНИЕ ЗАДАЧИ</Text>
            <TextInput style={[styles.input, { color: theme.colors.textPure, borderColor: theme.colors.borderMain }]} placeholder="Что нужно сделать?..." placeholderTextColor={theme.colors.textSecondary} value={newInputText} onChangeText={setNewInputText} autoFocus />
            <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: theme.colors.accentPrimary }]} onPress={handleSaveNewTask}>
              <Text style={{ color: "#141218", fontWeight: "bold" }}>ДОБАВИТЬ ЗАДАЧУ</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Модалка выбора друзей (Синдикат) */}
      <Modal visible={isFriendModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsFriendModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsFriendModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background, maxHeight: "80%" }]}>
            <View style={styles.sheetHeaderAlt}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>СИНДИКАТ // КОМАНДА</Text>
              <TouchableOpacity onPress={() => setIsFriendModalOpen(false)}>
                <CloseIcon size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <EnhancedFriendPicker theme={theme} selectedUserIds={assigneeIds} onToggle={toggleAssignee} currentUserId={currentUserId} />
            <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: theme.colors.accentPrimary, marginTop: 16 }]} onPress={() => setIsFriendModalOpen(false)}>
              <Text style={{ color: "#141218", fontWeight: "bold" }}>ГОТОВО ({assigneeIds.length})</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 60, paddingHorizontal: 20, paddingBottom: 32 },
  headerTitle: { fontSize: 11, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace", textTransform: "uppercase" },
  iconBtn: { padding: 4 },
  scrollContent: { paddingHorizontal: 20 },
  aiBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", height: 60, borderRadius: 16, marginBottom: 32, elevation: 8, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5 },
  aiBtnText: { fontSize: 13, fontWeight: "bold", letterSpacing: 1.5, fontFamily: "monospace" },
  aiLoaderContainer: { height: 120, justifyContent: "center", alignItems: "center", marginBottom: 16, flexDirection: "row", gap: 12 },
  glowCircle: { width: 40, height: 40, borderRadius: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 10 },
  glowCircleSmall: { width: 24, height: 24, borderRadius: 12, shadowColor: "#000", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 10 },
  aiLoadingText: { position: "absolute", bottom: -10, fontSize: 10, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace" },
  dividerRow: { flexDirection: "row", alignItems: "center", marginBottom: 32 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 10, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace", paddingHorizontal: 16 },
  draftContainer: { marginBottom: 24 },
  draftStageBlock: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 12 },
  draftStageHeader: { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
  stageIndexLabel: { fontSize: 12, fontWeight: "bold", letterSpacing: 1, fontFamily: "monospace", marginTop: 4, marginRight: 8 },
  draftStageTitleInput: { flex: 1, fontSize: 15, fontWeight: "bold", textTransform: "uppercase", padding: 0, margin: 0, lineHeight: 22 },
  draftTaskRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 10, borderTopWidth: 1 },
  taskBullet: { width: 4, height: 4, borderRadius: 2, marginTop: 10, marginRight: 12 },
  draftTaskTitleInput: { flex: 1, fontSize: 14, padding: 0, margin: 0, lineHeight: 20 },
  manualBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", height: 60, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", marginBottom: 16 },
  manualBtnText: { fontSize: 11, fontWeight: "bold", letterSpacing: 1, fontFamily: "monospace" },
  footer: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 16 },
  saveBtn: { flexDirection: "row", height: 60, borderRadius: 16, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  saveBtnText: { fontSize: 12, fontWeight: "bold", letterSpacing: 1.5, fontFamily: "monospace" },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0, 0, 0, 0.7)" },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  sheetTitle: { fontSize: 10, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace" },
  sheetHeaderAlt: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  input: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 16, marginBottom: 24 },
  confirmBtn: { height: 56, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  stageSelectPill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, marginRight: 8 },
  btnSecondary: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 12, borderWidth: 1, gap: 12 },
});
