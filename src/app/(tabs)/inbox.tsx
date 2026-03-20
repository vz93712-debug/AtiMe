import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Search,
  Clock,
  Target,
  ArrowDownUp,
  Square,
  CheckSquare,
  X as CloseIcon,
  LayoutGrid,
  Trash2,
  X,
  CheckCircle2,
  Circle,
  RefreshCw,
  AlignLeft,
  Play,
  Edit2,
  Users,
  Lock,
  UserPlus,
} from "lucide-react-native";
import Animated, {
  LinearTransition,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { of } from "rxjs";
import { catchError } from "rxjs/operators";

import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import Task from "../../database/models/Task";
import Goal from "../../database/models/Goal";
import HabitExecution from "../../database/models/HabitExecution";
import User from "../../database/models/User";

import { useThemeStore } from "../../store/themeStore";
import { useWizardStore } from "../../store/wizardStore";
import { useAuthStore } from "../../store/authStore";

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

const FILTERS = [
  "UNSORTED & OVERDUE",
  "TARGET TASKS",
  "HABITS",
  "COMPLETED",
  "MATERIALS",
  "ALL DATA",
];

const SORTS = [
  { id: "date_desc", label: "СНАЧАЛА НОВЫЕ (ПО ДАТЕ СОЗДАНИЯ)" },
  { id: "date_asc", label: "СНАЧАЛА СТАРЫЕ (ПО ДАТЕ СОЗДАНИЯ)" },
  { id: "priority", label: "СНАЧАЛА ВАЖНЫЕ (ПО ВЕСУ)" },
];

const getPriorityColor = (q: number, theme: any) => {
  switch (q) {
    case 4:
      return theme.colors.p4;
    case 3:
      return theme.colors.p3;
    case 2:
      return theme.colors.p2;
    default:
      return theme.colors.p1;
  }
};

const parseCron = (cron: string | null) => {
  if (!cron) return "";
  if (cron === "every") return "КАЖДЫЙ ДЕНЬ";
  const daysMap: Record<string, string> = {
    "1": "ПН",
    "2": "ВТ",
    "3": "СР",
    "4": "ЧТ",
    "5": "ПТ",
    "6": "СБ",
    "0": "ВС",
  };
  const parts = cron.split(" ");
  if (parts.length === 5)
    return parts[4]
      .split(",")
      .map((d) => daysMap[d])
      .join(", ");
  return "КАСТОМНОЕ";
};

const ParticipantRow = ({
  cloneTask,
  userObj,
  executions,
  theme,
  isMe,
  currentUserIsDone,
}: any) => {
  const safeUser = userObj || {
    username: isMe ? "You (Local)" : "Unknown",
    iconText: isMe ? "ME" : "??",
  };
  const isRoutine = cloneTask.cron !== null;
  const isDone = isRoutine
    ? executions.some((e: HabitExecution) => e.status === "done")
    : cloneTask.status === "completed";

  const showHidden = isRoutine && !isMe && !currentUserIsDone;

  return (
    <View style={styles.userRow}>
      <View
        style={[
          styles.userAvatar,
          { borderColor: isMe ? theme.colors.p1 : theme.colors.textSecondary },
        ]}
      >
        <Text
          style={{
            color: isMe ? theme.colors.p1 : theme.colors.textSecondary,
            fontSize: 10,
            fontWeight: "bold",
          }}
        >
          {safeUser.iconText || safeUser.username.substring(0, 2).toUpperCase()}
        </Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={[styles.userName, { color: theme.colors.textPure }]}>
          {safeUser.username} {isMe && userObj ? "(You)" : ""}
        </Text>
        <Text
          style={[
            styles.userRole,
            { color: isMe ? theme.colors.p1 : theme.colors.textSecondary },
          ]}
        >
          {isMe ? "OWNER" : "PARTICIPANT"}
        </Text>
      </View>

      {!showHidden ? (
        isDone ? (
          <CheckCircle2
            size={20}
            color={isMe ? theme.colors.p1 : theme.colors.textSecondary}
          />
        ) : (
          <Circle size={20} color={theme.colors.textSecondary} />
        )
      ) : (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: theme.colors.borderMain,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 8,
          }}
        >
          <Lock
            size={10}
            color={theme.colors.textSecondary}
            style={{ marginRight: 4 }}
          />
          <Text
            style={{
              fontSize: 9,
              fontWeight: "bold",
              color: theme.colors.textSecondary,
              letterSpacing: 1,
            }}
          >
            HIDDEN
          </Text>
        </View>
      )}
    </View>
  );
};

const EnhancedParticipantRow = withObservables(
  ["cloneTask", "currentDate"],
  ({ cloneTask, currentDate }: { cloneTask: Task; currentDate: Date }) => {
    const startOfDay = new Date(currentDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(currentDate);
    endOfDay.setHours(23, 59, 59, 999);
    return {
      cloneTask,
      users: database
        .get<User>("users")
        .query(Q.where("id", cloneTask.ownerId))
        .observe(),
      executions: cloneTask.cron
        ? database
            .get<HabitExecution>("habit_executions")
            .query(
              Q.where("task_id", cloneTask.id),
              Q.where(
                "execution_date",
                Q.between(startOfDay.getTime(), endOfDay.getTime())
              )
            )
            .observe()
        : of([]),
    };
  }
)(({ cloneTask, users, executions, theme, isMe, currentUserIsDone, currentDate }: any) => {
  const userObj = users[0] || null;
  return (
    <ParticipantRow
      cloneTask={cloneTask}
      userObj={userObj}
      executions={executions}
      theme={theme}
      isMe={isMe}
      currentUserIsDone={currentUserIsDone}
      currentDate={currentDate}
    />
  );
});

const ParticipantsBlock = ({
  task,
  cloneTasks,
  myExecutions,
  theme,
  currentUserId,
  currentDate,
  onManage,
}: any) => {
  const isRoutine = task.cron !== null;
  const currentUserIsDone = isRoutine
    ? myExecutions.some((e: HabitExecution) => e.status === "done")
    : task.status === "completed";
  const isOriginalOwner = true;

  if (!task.groupId || cloneTasks.length === 0) {
    return (
      <View
        style={[
          styles.participantsBox,
          {
            backgroundColor: theme.colors.surfaceCard,
            borderColor: theme.colors.borderMain,
          },
        ]}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <Text
            style={[
              styles.participantsTitle,
              { color: theme.colors.textSecondary, marginBottom: 0 },
            ]}
          >
            PERSONAL TASK (1)
          </Text>
          <TouchableOpacity
            onPress={() => onManage(task)}
            style={{ flexDirection: "row", alignItems: "center", padding: 4 }}
          >
            <UserPlus
              size={14}
              color={theme.colors.accentPrimary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={{
                fontSize: 10,
                fontWeight: "bold",
                color: theme.colors.accentPrimary,
                letterSpacing: 1,
              }}
            >
              SHARE
            </Text>
          </TouchableOpacity>
        </View>
        <EnhancedParticipantRow
          cloneTask={task}
          theme={theme}
          isMe={true}
          currentUserIsDone={true}
          currentDate={currentDate}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.participantsBox,
        {
          backgroundColor: theme.colors.surfaceCard,
          borderColor: theme.colors.borderMain,
        },
      ]}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <Text
          style={[
            styles.participantsTitle,
            { color: theme.colors.textSecondary, marginBottom: 0 },
          ]}
        >
          SYNDICATE ({cloneTasks.length})
        </Text>
        {isOriginalOwner && (
          <TouchableOpacity
            onPress={() => onManage(task)}
            style={{ flexDirection: "row", alignItems: "center", padding: 4 }}
          >
            <UserPlus
              size={14}
              color={theme.colors.accentPrimary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={{
                fontSize: 10,
                fontWeight: "bold",
                color: theme.colors.accentPrimary,
                letterSpacing: 1,
              }}
            >
              MANAGE
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {cloneTasks.map((clone: Task) => (
        <EnhancedParticipantRow
          key={clone.id}
          cloneTask={clone}
          theme={theme}
          isMe={clone.ownerId === currentUserId}
          currentUserIsDone={currentUserIsDone}
          currentDate={currentDate}
        />
      ))}
    </View>
  );
};

const EnhancedParticipantsBlock = withObservables(
  ["task", "currentUserId", "currentDate"],
  ({ task, currentUserId, currentDate }: any) => {
    const startOfToday = new Date(currentDate);
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(currentDate);
    endOfToday.setHours(23, 59, 59, 999);

    return {
      task,
      cloneTasks: task.groupId
        ? database
            .get<Task>("tasks")
            .query(Q.where("group_id", task.groupId))
            .observe()
        : of([]),
      myExecutions: task.cron
        ? database
            .get<HabitExecution>("habit_executions")
            .query(
              Q.where("task_id", task.id),
              Q.where(
                "execution_date",
                Q.between(startOfToday.getTime(), endOfToday.getTime())
              )
            )
            .observe()
        : of([]),
    };
  }
)(ParticipantsBlock as any);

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
    .query(Q.where("id", Q.notEq(currentUserId))) // 🔥 Исключаем самого себя
    .observe(),
}))(FriendPickerList as any);

const TaskCardItem = ({ task, goal, owner, currentUserId, onToggle, onPress, theme }: any) => {
  const pulseOpacity = useSharedValue(task.isDeadline ? 0.3 : 1);
  useEffect(() => {
    if (task.isDeadline)
      pulseOpacity.value = withRepeat(
        withTiming(1, { duration: 1200 }),
        -1,
        true
      );
    else pulseOpacity.value = 1;
  }, [task.isDeadline, pulseOpacity]);

  const markerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));
  const isCompleted = task.status === "completed";

  const now = new Date().getTime();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const hasExactTime =
    task.datetime &&
    (task.datetime.getHours() > 0 || task.datetime.getMinutes() > 0);

  let isOverdue = false;
  if (task.datetime && !isCompleted && !task.cron) {
    isOverdue = hasExactTime
      ? task.datetime.getTime() < now
      : task.datetime.getTime() < startOfToday.getTime();
  }

  let subText = "NEW DATA";
  let IconObj = LayoutGrid;
  let markerColor = getPriorityColor(task.quadrant || 4, theme);

  if (isCompleted) {
    subText = "COMPLETED";
    IconObj = CheckCircle2;
    markerColor = theme.colors.textSecondary;
  } else if (goal) {
    subText = `TARGET // ${goal.text.toUpperCase()}`;
    IconObj = Target;
  } else if (task.isMaterial) {
    subText = "MATERIAL";
    IconObj = Target;
    markerColor = theme.colors.p2;
  } else if (task.cron) {
    subText = `HABIT // ${parseCron(task.cron)}`;
    IconObj = RefreshCw;
  } else if (isOverdue) {
    subText = "PAST DUE";
    IconObj = Clock;
    markerColor = theme.colors.p4;
  } else if (task.isDeadline && task.datetime) {
    subText = `DUE: ${task.datetime.toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
    })}`;
    IconObj = Clock;
  }

  let timeStr = null;
  if (hasExactTime && task.datetime) {
    timeStr = `${task.datetime.getHours().toString().padStart(2, "0")}:${task.datetime
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
  }

  return (
    <AnimatedTouchableOpacity
      layout={LinearTransition.springify().damping(18).stiffness(150)}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surfaceCard,
          borderColor: theme.colors.borderMain,
        },
        isCompleted && { opacity: 0.4 },
      ]}
      activeOpacity={0.7}
      onPress={() => onPress(task)}
    >
      <Animated.View
        style={[
          styles.marker,
          { backgroundColor: markerColor },
          markerAnimatedStyle,
        ]}
      />
      <View style={styles.cardContent}>
        <View style={styles.metaRow}>
          <IconObj size={10} color={markerColor} style={{ marginRight: 6 }} />
          <Text
            style={[styles.metaText, { color: markerColor }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {subText}
          </Text>

          {owner && owner.id !== currentUserId && (
            <View style={{
              width: 14, height: 14, borderRadius: 7,
              backgroundColor: theme.colors.surfaceCard,
              borderWidth: 1, borderColor: theme.colors.p4,
              justifyContent: 'center', alignItems: 'center', marginLeft: 8
            }}>
              <Text style={{ fontSize: 7, fontWeight: 'bold', color: theme.colors.p4 }}>
                {owner.iconText || owner.username.substring(0, 2).toUpperCase()}
              </Text>
            </View>
          )}

          {task.groupId && (!owner || owner.id === currentUserId) && (
            <Users
              size={10}
              color={theme.colors.accentPrimary}
              style={{ marginLeft: 8 }}
            />
          )}

          {timeStr && (
            <View
              style={{ flexDirection: "row", alignItems: "center", marginLeft: 8 }}
            >
              <Text
                style={[styles.metaText, { color: theme.colors.textSecondary }]}
              >
                • {timeStr}
              </Text>
            </View>
          )}
          {task.description && (
            <AlignLeft
              size={10}
              color={theme.colors.textSecondary}
              style={{ marginLeft: 8 }}
            />
          )}
        </View>
        <Text style={[styles.cardTitle, { color: theme.colors.textPure }]}>
          {task.text}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.checkboxContainer}
        onPress={() => onToggle(task)}
      >
        {isCompleted ? (
          <CheckSquare size={22} color={theme.colors.textSecondary} />
        ) : (
          <Square size={22} color={theme.colors.textSecondary} />
        )}
      </TouchableOpacity>
    </AnimatedTouchableOpacity>
  );
};

const EnhancedTaskCardItem = withObservables(
  ["task"],
  ({ task }: { task: Task }) => ({
    task,
    goal: task.goalId
      ? database.get<Goal>("goals").findAndObserve(task.goalId).pipe(catchError(() => of(null)))
      : of(null),
    owner: database.get<User>("users").findAndObserve(task.ownerId).pipe(catchError(() => of(null))),
  })
)(TaskCardItem as any);

const InboxContent = ({ tasks, activeFilter, sortOrder, searchQuery, currentUserId }: any) => {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  const resetWizard = useWizardStore((s) => s.resetWizard);
  const setWizardField = useWizardStore((s) => s.setField);

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [quickEditTask, setQuickEditTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [manageTask, setManageTask] = useState<Task | null>(null);
  const [manageAssigneeIds, setManageAssigneeIds] = useState<string[]>([]);

  const toggleItem = async (task: Task) => {
    await database.write(async () => {
      await task.update(
        (t) =>
          (t.status = t.status === "completed" ? "in_progress" : "completed")
      );
    });
  };

  const handleDelete = async () => {
    if (!selectedTask) return;
    await database.write(async () => await selectedTask.markAsDeleted());
    setSelectedTask(null);
  };

  const handleStartTimer = () => {
    if (!selectedTask) return;
    const params = {
      taskId: selectedTask.id,
      taskTitle: selectedTask.text,
      blockId: selectedTask.timeZone || "anytime",
      itemType: selectedTask.cron ? "routine" : "task",
    };
    setSelectedTask(null);
    router.push({ pathname: "/focus", params });
  };

  const openQuickEdit = () => {
    if (!selectedTask) return;
    setEditTitle(selectedTask.text);
    setEditDesc(selectedTask.description || "");
    setQuickEditTask(selectedTask);
    setSelectedTask(null);
  };

  const saveQuickEdit = async () => {
    if (!quickEditTask || editTitle.trim() === "") return;
    try {
      await database.write(async () => {
        await quickEditTask.update((t) => {
          t.text = editTitle;
          t.description = editDesc;
        });
      });
    } catch (e) {
      console.error(e);
    }
    setQuickEditTask(null);
  };

  const handlePlanTask = async () => {
    if (!selectedTask) return;
    resetWizard();
    setWizardField("editingTaskId", selectedTask.id);
    setWizardField("title", selectedTask.text);
    setWizardField("description", selectedTask.description || "");
    setWizardField("type", selectedTask.cron ? "routine" : "task");
    setWizardField(
      "priority",
      selectedTask.quadrant ? (`p${selectedTask.quadrant}` as any) : "p4"
    );

    if (selectedTask.goalId) {
      try {
        const goal = await database
          .get<Goal>("goals")
          .find(selectedTask.goalId);
        setWizardField("goalId", goal.id as any);
        setWizardField("goalTitle", goal.text as any);
      } catch (error) {
        console.error("Не удалось найти цель", error);
      }
    }

    if (selectedTask.datetime) {
      setWizardField("date", selectedTask.datetime);
      const hasExactTime =
        selectedTask.datetime.getHours() > 0 ||
        selectedTask.datetime.getMinutes() > 0;
      if (hasExactTime) setWizardField("time" as any, selectedTask.datetime);
      else if (selectedTask.timeZone)
        setWizardField("timeZone", selectedTask.timeZone.toUpperCase() as any);
    }

    if (selectedTask.cron) {
      let daysArray: string[] = [];
      if (selectedTask.cron === "every")
        daysArray = ["M-0", "T-1", "W-2", "T-3", "F-4", "S-5", "S-6"];
      else {
        const parts = selectedTask.cron.split(" ");
        if (parts.length === 5) {
          const dayStrMap: Record<string, string> = {
            "1": "M-0",
            "2": "T-1",
            "3": "W-2",
            "4": "T-3",
            "5": "F-4",
            "6": "S-5",
            "0": "S-6",
          };
          daysArray = parts[4].split(",").map((n) => dayStrMap[n]);
        }
      }
      setWizardField("routineDays" as any, daysArray);
    }

    setSelectedTask(null);
    router.push("/wizard");
  };

  const handleOpenManage = async (task: Task) => {
    if (task.groupId) {
      const clones = await database
        .get<Task>("tasks")
        .query(Q.where("group_id", task.groupId))
        .fetch();
      setManageAssigneeIds(
        clones.map((c) => c.ownerId).filter((id) => id !== currentUserId)
      );
    } else {
      setManageAssigneeIds([]);
    }
    setManageTask(task);
    setIsManageModalOpen(true);
  };

  const handleSaveManage = async () => {
    if (!manageTask) return;
    await database.write(async () => {
      const tasksTable = database.get<Task>("tasks");
      let uuid = manageTask.groupId;

      if (!uuid && manageAssigneeIds.length > 0) {
        uuid = `sync-${Date.now()}`;
        await manageTask.update((t: Task) => (t.groupId = uuid));
      }

      if (uuid) {
        const existingClones = await tasksTable
          .query(Q.where("group_id", uuid))
          .fetch();
        const existingIds = existingClones
          .map((c: Task) => c.ownerId)
          .filter((id: string) => id !== currentUserId);

        const toDelete = existingClones.filter(
          (c: Task) =>
            c.ownerId !== currentUserId &&
            !manageAssigneeIds.includes(c.ownerId)
        );
        const toAdd = manageAssigneeIds.filter(
          (id: string) => !existingIds.includes(id)
        );

        for (const clone of toDelete) await clone.markAsDeleted();

        for (const friendId of toAdd) {
          await tasksTable.create((t: Task) => {
            t.text = manageTask.text;
            t.description = manageTask.description;
            t.status = "in_progress";
            t.ownerId = friendId;
            t.isMaterial = manageTask.isMaterial;
            t.cron = manageTask.cron;
            t.isDeadline = manageTask.isDeadline;
            t.datetime = manageTask.datetime;
            t.timeZone = manageTask.timeZone;
            t.quadrant = manageTask.quadrant;
            t.groupId = uuid;
            t.goalId = manageTask.goalId;
            t.stageId = manageTask.stageId;
          });
        }
      }
    });
    setManageTask(null);
    setIsManageModalOpen(false);
  };

  const toggleManageAssignee = (u: User) => {
    setManageAssigneeIds((prev) =>
      prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]
    );
  };

  let filtered = tasks.filter((t: Task) =>
    t.text.toLowerCase().includes(searchQuery.toLowerCase())
  );
  filtered.sort((a: Task, b: Task) => {
    if (sortOrder === "date_desc")
      return b.createdAt.getTime() - a.createdAt.getTime();
    if (sortOrder === "date_asc")
      return a.createdAt.getTime() - b.createdAt.getTime();
    if (sortOrder === "priority")
      return (b.quadrant || 1) - (a.quadrant || 1);
    return 0;
  });

  const now = new Date().getTime();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const overdueTasks = filtered.filter((t: Task) => {
    if (t.status === "completed" || t.cron || !t.datetime) return false;
    const taskTimeStart = new Date(t.datetime).setHours(0, 0, 0, 0);
    return taskTimeStart < startOfToday.getTime();
  });

  const unsortedTasks = filtered.filter((t: Task) => {
    if (t.status === "completed" || t.cron || t.isMaterial) return false;
    return !t.datetime;
  });

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeFilter === "UNSORTED & OVERDUE" ? (
          <>
            {overdueTasks.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.p4 }]}>
                  OVERDUE // ACTION REQUIRED
                </Text>
                {overdueTasks.map((task: Task) => (
                  <EnhancedTaskCardItem
                    key={task.id}
                    task={task}
                    onToggle={toggleItem}
                    onPress={setSelectedTask}
                    theme={theme}
                    currentUserId={currentUserId}
                  />
                ))}
              </View>
            )}
            {unsortedTasks.length > 0 && (
              <View style={styles.section}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  UNSORTED // NEW DATA
                </Text>
                {unsortedTasks.map((task: Task) => (
                  <EnhancedTaskCardItem
                    key={task.id}
                    task={task}
                    onToggle={toggleItem}
                    onPress={setSelectedTask}
                    theme={theme}
                    currentUserId={currentUserId}
                  />
                ))}
              </View>
            )}
          </>
        ) : (
          filtered.length > 0 && (
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {activeFilter}
              </Text>
              {filtered.map((task: Task) => (
                <EnhancedTaskCardItem
                  key={task.id}
                  task={task}
                  onToggle={toggleItem}
                  onPress={setSelectedTask}
                  theme={theme}
                  currentUserId={currentUserId}
                />
              ))}
            </View>
          )
        )}

        {filtered.length === 0 && (
          <View style={{ alignItems: "center", marginTop: 100 }}>
            <LayoutGrid
              size={48}
              color={theme.colors.textSecondary}
              style={{ opacity: 0.3, marginBottom: 16 }}
            />
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontFamily: "monospace",
                letterSpacing: 2,
                fontSize: 11,
              }}
            >
              NO TASKS FOUND
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={!!selectedTask}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSelectedTask(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setSelectedTask(null)}
          />
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.background },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>
                INBOX TASK OPTIONS
              </Text>
              <TouchableOpacity onPress={() => setSelectedTask(null)}>
                <CloseIcon size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              <Text
                style={{
                  color: theme.colors.textPure,
                  fontSize: 18,
                  fontWeight: "bold",
                  marginBottom: 8,
                }}
              >
                {selectedTask?.text}
              </Text>

              {selectedTask?.description && (
                <View
                  style={{
                    backgroundColor: theme.colors.surfaceCard,
                    padding: 12,
                    borderRadius: 12,
                    marginBottom: 24,
                  }}
                >
                  <Text
                    style={{ color: theme.colors.textSecondary, fontSize: 14 }}
                  >
                    {selectedTask.description}
                  </Text>
                </View>
              )}
              {!selectedTask?.description && <View style={{ height: 24 }} />}

              {selectedTask && (
                <EnhancedParticipantsBlock
                  task={selectedTask}
                  theme={theme}
                  currentUserId={currentUserId}
                  currentDate={new Date()}
                  onManage={handleOpenManage}
                />
              )}

              <View style={{ gap: 12 }}>
                <TouchableOpacity
                  style={[
                    styles.btnPrimary,
                    { backgroundColor: theme.colors.accentPrimary },
                  ]}
                  onPress={openQuickEdit}
                >
                  <Edit2 size={20} color="#141218" />
                  <Text style={{ color: "#141218", fontWeight: "bold" }}>
                    РЕДАКТИРОВАТЬ ДАННЫЕ
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.btnSecondary,
                    {
                      backgroundColor: theme.colors.surfaceCard,
                      borderColor: theme.colors.borderMain,
                    },
                  ]}
                  onPress={handlePlanTask}
                >
                  <LayoutGrid size={20} color={theme.colors.textPure} />
                  <Text style={{ color: theme.colors.textPure, fontWeight: "bold" }}>
                    ПЕРЕРАСПРЕДЕЛИТЬ
                  </Text>
                </TouchableOpacity>
                {!selectedTask?.cron && (
                  <TouchableOpacity
                    style={[
                      styles.btnSecondary,
                      {
                        backgroundColor: theme.colors.surfaceCard,
                        borderColor: theme.colors.borderMain,
                      },
                    ]}
                    onPress={handleStartTimer}
                  >
                    <Play
                      size={20}
                      color={theme.colors.textPure}
                      fill={theme.colors.textPure}
                    />
                    <Text
                      style={{ color: theme.colors.textPure, fontWeight: "bold" }}
                    >
                      НАЧАТЬ (ТАЙМЕР)
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[
                    styles.btnDanger,
                    {
                      backgroundColor: theme.colors.p4 + "15",
                      borderColor: theme.colors.p4 + "50",
                    },
                  ]}
                  onPress={handleDelete}
                >
                  <Trash2 size={20} color={theme.colors.p4} />
                  <Text style={{ color: theme.colors.p4, fontWeight: "bold" }}>
                    УДАЛИТЬ НАВСЕГДА
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!quickEditTask}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setQuickEditTask(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setQuickEditTask(null)}
          />
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.background },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>
                EDIT INFO
              </Text>
              <TouchableOpacity onPress={() => setQuickEditTask(null)}>
                <CloseIcon size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[
                styles.input,
                {
                  color: theme.colors.textPure,
                  borderBottomColor: theme.colors.borderMain,
                },
              ]}
              placeholder="Название..."
              placeholderTextColor={theme.colors.textSecondary}
              value={editTitle}
              onChangeText={setEditTitle}
            />
            <TextInput
              style={[
                styles.inputDesc,
                {
                  color: theme.colors.textPure,
                  borderBottomColor: theme.colors.borderMain,
                },
              ]}
              placeholder="Описание / Заметки..."
              placeholderTextColor={theme.colors.textSecondary}
              value={editDesc}
              onChangeText={setEditDesc}
              multiline
            />
            <TouchableOpacity
              style={[
                styles.saveBtn,
                {
                  backgroundColor: theme.colors.accentPrimary,
                  opacity: editTitle.trim() === "" ? 0.5 : 1,
                },
              ]}
              disabled={editTitle.trim() === ""}
              onPress={saveQuickEdit}
            >
              <Text style={[styles.saveBtnText, { color: "#141218" }]}>
                СОХРАНИТЬ
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={isManageModalOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsManageModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setIsManageModalOpen(false)}
          />
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.background, maxHeight: "80%" },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>
                MANAGE SYNDICATE
              </Text>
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
              style={[
                styles.saveBtn,
                { backgroundColor: theme.colors.accentPrimary, marginTop: 16 },
              ]}
              onPress={handleSaveManage}
            >
              <Text style={[styles.saveBtnText, { color: "#141218" }]}>
                СОХРАНИТЬ ({manageAssigneeIds.length})
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};
const EnhancedInboxContent = withObservables(
  ["activeFilter", "currentUserId"],
  ({ activeFilter, currentUserId }: any) => {
    const conditions: any[] = [Q.where("owner_id", currentUserId)];
    if (activeFilter === "UNSORTED & OVERDUE") {
      conditions.push(
        Q.where("status", "in_progress"),
        Q.where("cron", null),
        Q.where("is_material", false)
      );
    } else if (activeFilter === "TARGET TASKS") {
      conditions.push(
        Q.where("status", "in_progress"),
        Q.where("goal_id", Q.notEq(null))
      );
    } else if (activeFilter === "HABITS") {
      conditions.push(Q.where("cron", Q.notEq(null)));
    } else if (activeFilter === "COMPLETED") {
      conditions.push(Q.where("status", "completed"));
    } else if (activeFilter === "MATERIALS") {
      conditions.push(Q.where("is_material", true));
    }
    return {
      tasks: database
        .get<Task>("tasks")
        .query(...conditions)
        .observeWithColumns(["status", "text", "description"]),
    };
  }
)(InboxContent as any);
export default function InboxScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || "u1";

  const [activeFilter, setActiveFilter] = useState(FILTERS[0]);
  const [sortOrder, setSortOrder] = useState("priority");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [showSortModal, setShowSortModal] = useState(false);

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.header}>
        {isSearching ? (
          <View
            style={[
              styles.searchContainer,
              {
                backgroundColor: theme.colors.surfaceCard,
                borderColor: theme.colors.borderMain,
              },
            ]}
          >
            <Search
              size={20}
              color={theme.colors.textSecondary}
              style={{ marginLeft: 12 }}
            />
            <TextInput
              style={[styles.searchInput, { color: theme.colors.textPure }]}
              placeholder="Поиск по инбоксу..."
              placeholderTextColor={theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
            <TouchableOpacity
              onPress={() => {
                setIsSearching(false);
                setSearchQuery("");
              }}
              style={{ padding: 8 }}
            >
              <X size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => setIsSearching(true)}
            >
              <Search size={24} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
              DISPATCH // INBOX
            </Text>
            <TouchableOpacity
              style={[
                styles.avatarBtn,
                {
                  backgroundColor: theme.colors.surfaceCard,
                  borderColor: theme.colors.borderLight,
                },
              ]}
              onPress={() => router.push("/(profile)")}
            >
              <Text
                style={[
                  styles.avatarText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {(user as any)?.icon_text ||
                  (user as any)?.username?.substring(0, 2).toUpperCase() ||
                  "??"}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={styles.filterScroll}
        >
          {FILTERS.map((filter) => {
            const isActive = activeFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: isActive
                      ? theme.colors.accentPrimary
                      : theme.colors.surfaceCard,
                  },
                ]}
                onPress={() => setActiveFilter(filter)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterText,
                    {
                      color: isActive
                        ? "#141218"
                        : theme.colors.textSecondary,
                    },
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <View style={{ paddingLeft: 12 }}>
          <TouchableOpacity
            style={[
              styles.sortBtn,
              { backgroundColor: theme.colors.surfaceCard },
            ]}
            onPress={() => setShowSortModal(true)}
          >
            <ArrowDownUp size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <EnhancedInboxContent
        activeFilter={activeFilter}
        sortOrder={sortOrder}
        searchQuery={searchQuery}
        currentUserId={currentUserId}
      />

      <Modal
        visible={showSortModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowSortModal(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowSortModal(false)}
          />
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.background },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.textPure }]}>
                SORT INBOX
              </Text>
              <TouchableOpacity onPress={() => setShowSortModal(false)}>
                <CloseIcon size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={{ gap: 12 }}>
              {SORTS.map((sort) => (
                <TouchableOpacity
                  key={sort.id}
                  style={[
                    styles.btnSecondary,
                    {
                      borderColor:
                        sortOrder === sort.id
                          ? theme.colors.accentPrimary
                          : theme.colors.borderMain,
                    },
                  ]}
                  onPress={() => {
                    setSortOrder(sort.id);
                    setShowSortModal(false);
                  }}
                >
                  <Text
                    style={{
                      color:
                        sortOrder === sort.id
                          ? theme.colors.accentPrimary
                          : theme.colors.textPure,
                      fontWeight: "bold",
                    }}
                  >
                    {sort.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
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
    minHeight: 100,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  iconBtn: {
    padding: 4,
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 12,
    fontSize: 14,
  },
  filterContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingRight: 20,
  },
  filterScroll: {
    paddingLeft: 20,
    gap: 12,
    paddingRight: 12,
  },
  filterPill: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  filterText: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  sortBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
    paddingTop: 16,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
    marginBottom: 16,
    textTransform: "uppercase",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    minHeight: 76,
  },
  marker: {
    width: 4,
    height: "60%",
    borderRadius: 2,
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
    marginRight: 12,
    justifyContent: "center",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    overflow: "hidden",
  },
  metaText: {
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 1,
    textTransform: "uppercase",
    overflow: "hidden",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 20,
  },
  checkboxContainer: {
    padding: 4,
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
    marginBottom: 24,
  },
  sheetTitle: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 2,
  },
  btnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  btnSecondary: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 16,
  },
  btnDanger: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 16,
  },
  input: {
    fontSize: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  inputDesc: {
    fontSize: 14,
    paddingVertical: 16,
    borderBottomWidth: 1,
    marginBottom: 32,
    minHeight: 80,
  },
  saveBtn: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  participantsBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  participantsTitle: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 16,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ffffff10",
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 2,
  },
  userRole: {
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 1,
  },
});
