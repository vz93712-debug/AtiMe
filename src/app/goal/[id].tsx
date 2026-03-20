import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Edit2,
  Square,
  CheckCircle2,
  Users,
  UserPlus,
  X as CloseIcon,
  ShieldAlert,
  ChevronRight,
  Calendar,
  Trash2,
  Plus,
  CheckSquare,
} from "lucide-react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import Goal from "../../database/models/Goal";
import Stage from "../../database/models/Stage";
import Task from "../../database/models/Task";
import GoalMember from "../../database/models/GoalMember";
import User from "../../database/models/User";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

// --- КОМПОНЕНТЫ ВЫБОРА ДРУЗЕЙ ---
const FriendPickerList = ({ users, selectedUserIds, onToggle, theme }: any) => {
  if (users.length === 0) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 32 }}>
        <Text style={{ color: theme.colors.textSecondary, fontFamily: "monospace", fontSize: 11 }}>
          НЕТ ДОСТУПНЫХ ДРУЗЕЙ
        </Text>
      </View>
    );
  }
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24, gap: 12 }}>
      {users.map((u: User) => {
        const isSelected = selectedUserIds.includes(u.id);
        return (
          <TouchableOpacity
            key={u.id}
            style={[
              styles.btnSecondary,
              {
                backgroundColor: isSelected ? theme.colors.p4 + "15" : theme.colors.surfaceCard,
                borderColor: isSelected ? theme.colors.p4 : theme.colors.borderMain,
              },
            ]}
            onPress={() => onToggle(u)}
          >
            {isSelected ? <CheckSquare size={18} color={theme.colors.p4} /> : <Square size={18} color={theme.colors.textSecondary} />}
            <Text style={{ color: isSelected ? theme.colors.p4 : theme.colors.textPure, fontWeight: "bold", flex: 1, marginLeft: 12 }}>
              {u.username}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const EnhancedFriendPicker = withObservables(["currentUserId"], ({ currentUserId }: any) => ({
  users: database.get<User>("users").query(Q.where("id", Q.notEq(currentUserId))).observe(),
}))(FriendPickerList as any);


const MemberAvatarPreview = ({ user, member, theme, index }: any) => {
  const roleColor = member.role === "owner" ? theme.colors.accentPrimary : theme.colors.textSecondary;
  const initials = user?.iconText || user?.username?.substring(0, 2).toUpperCase() || "??";

  return (
    <View style={[styles.collabAvatarPreview, { borderColor: theme.colors.surfaceCard, marginLeft: index > 0 ? -12 : 0, zIndex: 10 - index }]}>
      <Text style={{ fontSize: 10, fontWeight: "bold", color: roleColor }}>{initials}</Text>
    </View>
  );
};

const EnhancedMemberAvatarPreview = withObservables(["member"], ({ member }: { member: GoalMember }) => ({
  member,
  user: member.user.observe(),
}))(MemberAvatarPreview as any);

const MemberRow = ({ user, member, theme, isLast }: any) => {
  const roleColor = member.role === "owner" ? theme.colors.accentPrimary : member.role === "editor" ? theme.colors.textPure : theme.colors.textSecondary;
  const initials = user?.iconText || user?.username?.substring(0, 2).toUpperCase() || "??";

  return (
    <View style={[styles.userRow, isLast && { borderBottomWidth: 0, paddingBottom: 0, marginBottom: 0, borderColor: theme.colors.borderMain }]}>
      <View style={[styles.userAvatar, { borderColor: roleColor }]}>
        <Text style={{ color: roleColor, fontSize: 10, fontWeight: "bold" }}>{initials}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={[styles.userName, { color: theme.colors.textPure }]}>{user?.username || "Unknown"}</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {member.role === "owner" && <ShieldAlert size={10} color={roleColor} style={{ marginRight: 4 }} />}
          <Text style={[styles.userRole, { color: roleColor }]}>{member.role.toUpperCase()}</Text>
        </View>
      </View>
    </View>
  );
};

const EnhancedMemberRow = withObservables(["member"], ({ member }: { member: GoalMember }) => ({
  member,
  user: member.user.observe(),
}))(MemberRow as any);

const GoalDetailsContent = ({ goal, stages, tasks, goalMembers, currentUserId }: any) => {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  const [isCollabModalOpen, setIsCollabModalOpen] = useState(false);
  const [isDeepEditOpen, setIsDeepEditOpen] = useState(false);
  const [editData, setEditData] = useState<any>(null);

  // Стейты для управления друзьями
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [manageAssigneeIds, setManageAssigneeIds] = useState<string[]>([]);

  // Владелец может управлять правами
  const isOwner = goal.ownerId === currentUserId;
  const isSoloGoal = goalMembers.length <= 1;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t: Task) => t.status === "completed").length;
  const completedPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const daysLeft = goal.datetime
    ? Math.max(0, Math.ceil((goal.datetime.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))
    : "—";

  const treeStages = stages
    .sort((a: Stage, b: Stage) => a.order - b.order)
    .map((s: Stage) => {
      const stageTasks = tasks.filter((t: Task) => t.stageId === s.id);
      const isStageCompleted = stageTasks.length > 0 && stageTasks.every((t: Task) => t.status === "completed");

      return {
        id: s.id,
        title: s.text,
        isCompleted: isStageCompleted,
        tasks: stageTasks.map((t: Task) => ({
          id: t.id,
          title: t.text,
          completed: t.status === "completed",
          markerColor: theme.colors[`p${t.quadrant || 4}` as keyof typeof theme.colors] || theme.colors.p2,
        })),
      };
    });

  const stagesLeft = treeStages.filter((s: any) => !s.isCompleted).length;

  const toggleTask = async (taskId: string) => {
    const task = tasks.find((t: Task) => t.id === taskId);
    if (!task) return;
    await database.write(async () => {
      await task.update((t) => (t.status = t.status === "completed" ? "in_progress" : "completed"));
    });
  };

  const handleOpenManage = () => {
    setIsCollabModalOpen(false); // Закрываем окно текущих участников
    const existingIds = goalMembers.map((m: GoalMember) => m.userId).filter((id: string) => id !== currentUserId);
    setManageAssigneeIds(existingIds);
    setIsManageModalOpen(true);
  };

  const toggleManageAssignee = (u: User) => {
    setManageAssigneeIds((prev) =>
      prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]
    );
  };

  const handleSaveManage = async () => {
    await database.write(async () => {
      const membersTable = database.get<GoalMember>("goal_members");
      const existingMembers = await membersTable.query(Q.where("goal_id", goal.id)).fetch();
      const existingIds = existingMembers.map((m) => m.userId).filter((id) => id !== currentUserId);

      const toDelete = existingMembers.filter((m) => m.userId !== currentUserId && !manageAssigneeIds.includes(m.userId));
      const toAdd = manageAssigneeIds.filter((id) => !existingIds.includes(id));

      const batches: any[] = [];

      // Удаляем лишних
      for (const m of toDelete) batches.push(m.prepareMarkAsDeleted());

      // Добавляем новых
            for (const userId of toAdd) {
              batches.push(membersTable.prepareCreate((m) => {
                m.goalId = goal.id;
                m.userId = userId;
                m.role = "editor"; // ✅ ИСПРАВЛЕНО
                m.joinedAt = new Date();
              }));
            }

      if (batches.length > 0) await database.batch(...batches);
    });
    setIsManageModalOpen(false);
  };

  const openDeepEdit = () => {
    setEditData({
      title: goal.text,
      description: goal.description || "",
      deadline: goal.datetime,
      stages: JSON.parse(JSON.stringify(treeStages)),
    });
    setIsDeepEditOpen(true);
  };

  const updateEditStageTitle = (stageId: string, val: string) =>
    setEditData((prev: any) => ({ ...prev, stages: prev.stages.map((s: any) => (s.id === stageId ? { ...s, title: val } : s)) }));
  const updateEditTaskTitle = (stageId: string, taskId: string, val: string) =>
    setEditData((prev: any) => ({
      ...prev,
      stages: prev.stages.map((s: any) =>
        s.id === stageId ? { ...s, tasks: s.tasks.map((t: any) => (t.id === taskId ? { ...t, title: val } : t)) } : s
      ),
    }));
  const deleteEditStage = (stageId: string) =>
    setEditData((prev: any) => ({ ...prev, stages: prev.stages.filter((s: any) => s.id !== stageId) }));
  const deleteEditTask = (stageId: string, taskId: string) =>
    setEditData((prev: any) => ({
      ...prev,
      stages: prev.stages.map((s: any) => (s.id === stageId ? { ...s, tasks: s.tasks.filter((t: any) => t.id !== taskId) } : s)),
    }));
  const addEditStage = () =>
    setEditData((prev: any) => ({ ...prev, stages: [...prev.stages, { id: `s_${Date.now()}`, title: "НОВЫЙ ЭТАП", isCompleted: false, tasks: [] }] }));
  const addEditTask = (stageId: string) =>
    setEditData((prev: any) => ({
      ...prev,
      stages: prev.stages.map((s: any) =>
        s.id === stageId ? { ...s, tasks: [...s.tasks, { id: `t_${Date.now()}`, title: "Новая задача...", completed: false, markerColor: theme.colors.p2 }] } : s
      ),
    }));

  const saveDeepEdit = async () => {
    await database.write(async () => {
      await goal.update((g: Goal) => {
        g.text = editData.title;
        g.description = editData.description;
        g.datetime = editData.deadline;
      });
      const batches: any[] = [];
      const draftStageIds = editData.stages.map((s: any) => s.id);

      for (const s of stages) {
        if (!draftStageIds.includes(s.id)) {
          batches.push(s.prepareMarkAsDeleted());
          const stageTasks = tasks.filter((t: Task) => t.stageId === s.id);
          for (const st of stageTasks) batches.push(st.prepareMarkAsDeleted());
        }
      }

      for (let i = 0; i < editData.stages.length; i++) {
        const ds = editData.stages[i];
        let currentStageId = ds.id;
        if (ds.id.startsWith("s_")) {
          const newS = database.get<Stage>("stages").prepareCreate((s) => {
            s.goalId = goal.id;
            s.text = ds.title;
            s.order = i;
            s.isCompleted = false;
          });
          batches.push(newS);
          currentStageId = newS.id;
        } else {
          const existingS = stages.find((s: Stage) => s.id === ds.id);
          if (existingS) batches.push(existingS.prepareUpdate((s) => { s.text = ds.title; s.order = i; }));
        }

        const draftTaskIds = ds.tasks.map((t: any) => t.id);
        if (!ds.id.startsWith("s_")) {
          const originalTasks = tasks.filter((t: Task) => t.stageId === ds.id);
          for (const ot of originalTasks) {
            if (!draftTaskIds.includes(ot.id)) batches.push(ot.prepareMarkAsDeleted());
          }
        }

        for (let j = 0; j < ds.tasks.length; j++) {
          const dt = ds.tasks[j];
          if (dt.id.startsWith("t_")) {
            batches.push(
              database.get<Task>("tasks").prepareCreate((t) => {
                t.goalId = goal.id;
                t.stageId = currentStageId;
                t.text = dt.title;
                t.status = "in_progress";
                t.ownerId = currentUserId;
                t.quadrant = 4;
                t.isMaterial = false;
                t.isDeadline = false;
              })
            );
          } else {
            const existingT = tasks.find((t: Task) => t.id === dt.id);
            if (existingT && existingT.text !== dt.title) batches.push(existingT.prepareUpdate((t) => (t.text = dt.title)));
          }
        }
      }
      if (batches.length > 0) await database.batch(...batches);
    });
    setIsDeepEditOpen(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>TARGET DETAILS</Text>
        {isOwner ? (
          <TouchableOpacity style={styles.iconBtn} onPress={openDeepEdit}>
            <Edit2 size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 32 }} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.mainTitle, { color: theme.colors.textPure }]}>{goal.text}</Text>
        {goal.description ? (
          <Text style={[styles.mainDescription, { color: theme.colors.textSecondary }]}>{goal.description}</Text>
        ) : null}

        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <Text style={[styles.statValue, { color: theme.colors.accentPrimary }]}>{completedPercent}%</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>COMPLETED</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <Text style={[styles.statValue, { color: theme.colors.textPure }]}>{stagesLeft}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>STAGES LEFT</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <Text style={[styles.statValue, { color: theme.colors.p4 }]}>{daysLeft}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>DAYS LEFT</Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.colors.textPure }]}>ROADMAP & STAGES</Text>

        <View style={styles.timelineContainer}>
          {treeStages.map((stage: any, index: number) => {
            const isLastStage = index === treeStages.length - 1;
            return (
              <View key={stage.id} style={styles.stageRow}>
                <View style={styles.timelineLeft}>
                  <View style={[styles.timelineNode, { borderColor: stage.isCompleted ? theme.colors.accentPrimary : theme.colors.textPure, backgroundColor: stage.isCompleted ? theme.colors.accentPrimary : "transparent" }]} />
                  {!isLastStage && <View style={[styles.timelineLine, { backgroundColor: theme.colors.borderMain }]} />}
                </View>

                <View style={styles.timelineRight}>
                  <Text style={[styles.stageTitle, { color: stage.isCompleted ? theme.colors.textSecondary : theme.colors.textPure }]}>
                    STAGE {index + 1}: {stage.title}
                  </Text>
                  {stage.tasks.map((task: any) => (
                    <AnimatedTouchableOpacity
                      key={task.id}
                      layout={LinearTransition.springify().damping(18).stiffness(150)}
                      style={[styles.taskCard, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}
                      activeOpacity={0.7}
                      onPress={() => toggleTask(task.id)}
                    >
                      <View style={[styles.taskMarker, { backgroundColor: task.markerColor, opacity: task.completed ? 0.3 : 1 }]} />
                      <Text style={[styles.taskTitle, { color: theme.colors.textPure, textDecorationLine: task.completed ? "line-through" : "none", opacity: task.completed ? 0.5 : 1 }]}>
                        {task.title}
                      </Text>
                      {task.completed ? <CheckCircle2 size={20} color={theme.colors.textSecondary} /> : <Square size={20} color={theme.colors.textSecondary} />}
                    </AnimatedTouchableOpacity>
                  ))}
                </View>
              </View>
            );
          })}

          {tasks.filter((t: Task) => !t.stageId).length > 0 && (
            <View style={{ marginTop: 24 }}>
              <Text style={[styles.stageTitle, { color: theme.colors.textSecondary, marginBottom: 12 }]}>ОБЩИЕ ЗАДАЧИ (БЕЗ ЭТАПА)</Text>
              {tasks
                .filter((t: Task) => !t.stageId)
                .map((task: Task) => (
                  <AnimatedTouchableOpacity
                    key={task.id}
                    layout={LinearTransition.springify().damping(18).stiffness(150)}
                    style={[styles.taskCard, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain, marginLeft: 16 }]}
                    activeOpacity={0.7}
                    onPress={() => toggleTask(task.id)}
                  >
                    <View style={[styles.taskMarker, { backgroundColor: theme.colors[`p${task.quadrant || 4}` as keyof typeof theme.colors] || theme.colors.p2, opacity: task.status === "completed" ? 0.3 : 1 }]} />
                    <Text style={[styles.taskTitle, { color: theme.colors.textPure, textDecorationLine: task.status === "completed" ? "line-through" : "none", opacity: task.status === "completed" ? 0.5 : 1 }]}>
                      {task.text}
                    </Text>
                    {task.status === "completed" ? <CheckCircle2 size={20} color={theme.colors.textSecondary} /> : <Square size={20} color={theme.colors.textSecondary} />}
                  </AnimatedTouchableOpacity>
                ))}
            </View>
          )}
        </View>

        <View style={{ marginTop: 24 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPure }]}>NETWORK // ACCESS</Text>
          <TouchableOpacity style={[styles.teamPreviewCard, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]} activeOpacity={0.8} onPress={() => setIsCollabModalOpen(true)}>
            {isSoloGoal ? (
              <>
                <View style={[styles.teamPreviewIcon, { backgroundColor: theme.colors.borderLight }]}><UserPlus size={20} color={theme.colors.textPure} /></View>
                <View style={styles.teamPreviewInfo}>
                  <Text style={[styles.teamPreviewTitle, { color: theme.colors.textPure }]}>Социальная цель</Text>
                  <Text style={[styles.teamPreviewSub, { color: theme.colors.textSecondary }]}>ПРИГЛАСИТЬ ДРУЗЕЙ В ЦЕЛЬ</Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.avatarStackPreview}>
                  {goalMembers.slice(0, 3).map((member: GoalMember, index: number) => (
                    <EnhancedMemberAvatarPreview key={member.id} member={member} index={index} theme={theme} />
                  ))}
                </View>
                <View style={styles.teamPreviewInfo}>
                  <Text style={[styles.teamPreviewTitle, { color: theme.colors.textPure }]}>Управление доступом</Text>
                  <Text style={[styles.teamPreviewSub, { color: theme.colors.textSecondary }]}>{goalMembers.length} УЧАСТНИКА(ОВ)</Text>
                </View>
              </>
            )}
            <ChevronRight size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Модалка со списком текущих участников */}
      <Modal visible={isCollabModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsCollabModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsCollabModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.surfaceCard, maxHeight: "85%" }]}>
            <View style={styles.sheetHeader}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Users size={20} color={theme.colors.textPure} style={{ marginRight: 12 }} />
                <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>NETWORK // ACCESS</Text>
              </View>
              <TouchableOpacity onPress={() => setIsCollabModalOpen(false)}><CloseIcon size={24} color={theme.colors.textSecondary} /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {isSoloGoal ? (
                <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, marginBottom: 16, textAlign: "center" }]}>SOLO PROTOCOL // ПРИГЛАСИТЕ УЧАСТНИКОВ</Text>
              ) : (
                <>
                  <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, marginBottom: 16 }]}>TEAM MEMBERS ({goalMembers.length})</Text>
                  <View style={[styles.participantsBox, { borderColor: theme.colors.borderMain }]}>
                    {goalMembers.map((member: GoalMember, index: number) => (
                      <EnhancedMemberRow key={member.id} member={member} theme={theme} isLast={index === goalMembers.length - 1} />
                    ))}
                  </View>
                </>
              )}
              {isOwner && (
                <TouchableOpacity
                  style={[styles.inviteBtn, { borderColor: theme.colors.borderMain }]}
                  activeOpacity={0.7}
                  onPress={handleOpenManage}
                >
                  <UserPlus size={18} color={theme.colors.textPure} />
                  <Text style={{ color: theme.colors.textPure, fontSize: 12, fontWeight: "bold", marginLeft: 12, letterSpacing: 1 }}>
                    MANAGE SYNDICATE
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Новая модалка для изменения состава (Синдикат) */}
      <Modal visible={isManageModalOpen} transparent={true} animationType="slide" onRequestClose={() => setIsManageModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsManageModalOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background, maxHeight: "80%" }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>MANAGE SYNDICATE</Text>
              <TouchableOpacity onPress={() => setIsManageModalOpen(false)}>
                <CloseIcon size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <EnhancedFriendPicker
              theme={theme}
              selectedUserIds={manageAssigneeIds}
              onToggle={toggleManageAssignee}
              currentUserId={currentUserId}
            />
            <TouchableOpacity
              style={[styles.saveEditBtn, { backgroundColor: theme.colors.accentPrimary, marginTop: 16 }]}
              onPress={handleSaveManage}
            >
              <Text style={{ color: "#141218", fontWeight: "bold" }}>
                СОХРАНИТЬ ИЗМЕНЕНИЯ ({manageAssigneeIds.length})
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={isDeepEditOpen} transparent={true} animationType="slide" onRequestClose={() => setIsDeepEditOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalOverlay}>
          <View style={[styles.modalSheetFull, { backgroundColor: theme.colors.background }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>EDIT CONFIGURATION</Text>
              <TouchableOpacity onPress={() => setIsDeepEditOpen(false)}><CloseIcon size={24} color={theme.colors.textSecondary} /></TouchableOpacity>
            </View>

            {editData && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
                <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary, marginBottom: 12 }]}>BASE PARAMETERS</Text>

                <View style={[styles.editBlock, { borderColor: theme.colors.borderMain }]}>
                  <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, marginBottom: 8 }]}>GOAL TITLE</Text>
                  <TextInput style={[styles.deepInput, { color: theme.colors.textPure, borderColor: theme.colors.borderLight }]} value={editData.title} onChangeText={(val) => setEditData({ ...editData, title: val })} multiline />

                  <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, marginBottom: 8, marginTop: 16 }]}>DESCRIPTION</Text>
                  <TextInput style={[styles.deepInput, { color: theme.colors.textPure, borderColor: theme.colors.borderLight, minHeight: 60 }]} value={editData.description} onChangeText={(val) => setEditData({ ...editData, description: val })} multiline />

                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 16, justifyContent: "space-between" }}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Calendar size={16} color={theme.colors.accentPrimary} style={{ marginRight: 8 }} />
                      <Text style={[styles.cardLabel, { color: theme.colors.textPure }]}>
                        {editData.deadline ? `DEADLINE: ${new Date(editData.deadline).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }).toUpperCase()}` : "БЕЗ ДЕДЛАЙНА"}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary, marginTop: 24, marginBottom: 12 }]}>STRUCTURE (ROADMAP)</Text>

                {editData.stages.map((stage: any, sIdx: number) => (
                  <View key={stage.id} style={[styles.editStageBlock, { borderColor: theme.colors.borderMain }]}>
                    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
                      <Text style={[styles.cardLabel, { color: theme.colors.textSecondary, flex: 1 }]}>STAGE {sIdx + 1}</Text>
                      <TouchableOpacity onPress={() => deleteEditStage(stage.id)}><Trash2 size={16} color={theme.colors.p4} /></TouchableOpacity>
                    </View>
                    <TextInput style={[styles.deepInput, { color: theme.colors.textPure, borderColor: theme.colors.borderLight, marginBottom: 16 }]} value={stage.title} onChangeText={(val) => updateEditStageTitle(stage.id, val)} />

                    {stage.tasks.map((task: any) => (
                      <View key={task.id} style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                        <View style={{ width: 12, height: 1, backgroundColor: theme.colors.borderMain, marginRight: 8 }} />
                        <TextInput style={[styles.deepInputTask, { color: theme.colors.textSecondary, borderColor: "transparent", flex: 1 }]} value={task.title} onChangeText={(val) => updateEditTaskTitle(stage.id, task.id, val)} />
                        <TouchableOpacity onPress={() => deleteEditTask(stage.id, task.id)} style={{ padding: 4 }}><CloseIcon size={16} color={theme.colors.textSecondary} /></TouchableOpacity>
                      </View>
                    ))}

                    <TouchableOpacity style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }} onPress={() => addEditTask(stage.id)}>
                      <Plus size={14} color={theme.colors.accentPrimary} style={{ marginRight: 6 }} />
                      <Text style={{ color: theme.colors.accentPrimary, fontSize: 11, fontWeight: "bold" }}>ДОБАВИТЬ ЗАДАЧУ</Text>
                    </TouchableOpacity>
                  </View>
                ))}

                <TouchableOpacity style={[styles.inviteBtn, { borderColor: theme.colors.borderMain, marginTop: 8 }]} activeOpacity={0.7} onPress={addEditStage}>
                  <Plus size={18} color={theme.colors.textSecondary} />
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: "bold", marginLeft: 12, letterSpacing: 1 }}>ДОБАВИТЬ НОВЫЙ ЭТАП</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            <View style={{ paddingTop: 16, paddingBottom: 24 }}>
              <TouchableOpacity style={[styles.saveEditBtn, { backgroundColor: theme.colors.accentPrimary }]} onPress={saveDeepEdit}>
                <Text style={{ color: "#141218", fontWeight: "bold", letterSpacing: 1 }}>СОХРАНИТЬ КОНФИГУРАЦИЮ</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const EnhancedTargetDetails = withObservables(["goalId", "currentUserId"], ({ goalId, currentUserId }: { goalId: string, currentUserId: string }) => {
  const goal = database.get<Goal>("goals").findAndObserve(goalId);
  return {
    goal,
    stages: database.get<Stage>("stages").query(Q.where("goal_id", goalId)).observeWithColumns(["text", "is_completed", "order"]),
    tasks: database.get<Task>("tasks").query(
      Q.where("goal_id", goalId),
      Q.or(
        Q.where("owner_id", currentUserId),
        Q.where("owner_id", null)
      )
    ).observeWithColumns(["text", "status", "stage_id", "quadrant"]),
    goalMembers: database.get<GoalMember>("goal_members").query(Q.where("goal_id", goalId)).observe(),
  };
})(GoalDetailsContent as any);

export default function TargetDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || "u1";

  if (!id) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  }
  return <EnhancedTargetDetails goalId={id as string} currentUserId={currentUserId} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
    textTransform: "uppercase",
  },
  iconBtn: {
    padding: 8,
    marginHorizontal: -8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
    lineHeight: 32,
  },
  mainDescription: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 32,
  },
  statBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
    marginBottom: 16,
  },
  timelineContainer: {
    paddingLeft: 4,
  },
  stageRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  timelineLeft: {
    width: 24,
    alignItems: "center",
  },
  timelineNode: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    marginTop: 4,
    zIndex: 2,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    marginTop: -10,
    marginBottom: -20,
    zIndex: 1,
  },
  timelineRight: {
    flex: 1,
    paddingLeft: 16,
    paddingBottom: 32,
  },
  stageTitle: {
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
    marginBottom: 16,
    marginTop: 2,
  },
  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  taskMarker: {
    width: 3,
    height: "60%",
    borderRadius: 2,
    marginRight: 16,
  },
  taskTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
  },
  teamPreviewCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  teamPreviewIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  avatarStackPreview: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
    width: 64,
  },
  collabAvatarPreview: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#141218",
  },
  teamPreviewInfo: {
    flex: 1,
  },
  teamPreviewTitle: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  teamPreviewSub: {
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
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
    marginBottom: 32,
  },
  sheetTitle: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  cardLabel: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  participantsBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#ffffff10",
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
    justifyContent: "center",
  },
  userName: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  userRole: {
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  inviteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
  },
  modalSheetFull: {
    flex: 0.95,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 0,
  },
  editBlock: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  editStageBlock: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  deepInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },
  deepInputTask: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    fontSize: 14,
  },
  saveEditBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  btnSecondary: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
});
