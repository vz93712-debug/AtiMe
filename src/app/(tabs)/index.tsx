import React, { useState, useMemo, useCallback, useEffect } from "react";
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
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import {
  Search,
  Square,
  CheckSquare,
  Circle,
  CheckCircle2,
  X as CloseIcon,
  Inbox,
  Trash2,
  Clock,
  Play,
  Edit2,
  Target,
  Folder,
  Users,
  Repeat,
  Lock,
  UserPlus,
  X,
} from "lucide-react-native";
import Animated, {
  LinearTransition,
  withRepeat,
  withTiming,
  useSharedValue,
  useAnimatedStyle,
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
import { useAuthStore } from "../../store/authStore";

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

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
    const startOfDay = new Date(currentDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(currentDate);
    endOfDay.setHours(23, 59, 59, 999);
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
                Q.between(startOfDay.getTime(), endOfDay.getTime())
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

const TaskCard = ({
  task,
  goal,
  owner,
  currentUserId,
  isRoutine,
  myExecutions,
  theme,
  onOpenOptions,
  currentDate,
}: any) => {
  const isCompleted = isRoutine
    ? myExecutions.some((e: HabitExecution) => e.status === "done")
    : task.status === "completed";
  const priorityColor =
    theme.colors[`p${task.quadrant || 4}`] || theme.colors.p4;

  const actualToday = new Date();
  actualToday.setHours(0, 0, 0, 0);
  const viewDay = new Date(currentDate);
  viewDay.setHours(0, 0, 0, 0);
  const isViewingActualToday = actualToday.getTime() === viewDay.getTime();

  const isCheckboxDisabled = isRoutine && !isViewingActualToday;

  const opacity = useSharedValue(1);
  useEffect(() => {
    if (task.isDeadline && !isCompleted)
      opacity.value = withRepeat(withTiming(0.3, { duration: 800 }), -1, true);
    else opacity.value = 1;
  }, [task.isDeadline, isCompleted]);
  const animatedMarkerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const toggleStatus = async () => {
    if (isCheckboxDisabled) return;
    await database.write(async () => {
      if (isRoutine) {
        const targetDate = new Date(currentDate);
        targetDate.setHours(0, 0, 0, 0);
        const existingExec = await database
          .get<HabitExecution>("habit_executions")
          .query(
            Q.where("task_id", task.id),
            Q.where("execution_date", targetDate.getTime())
          )
          .fetch();
        if (existingExec.length > 0) {
          const newStatus = isCompleted ? "skipped" : "done";
          await existingExec[0].update((e) => (e.status = newStatus));
          await task.update((t: Task) => {
            const current = t.currentStreak || 0;
            t.currentStreak =
              newStatus === "done" ? current + 1 : Math.max(0, current - 1);
          });
        } else {
          await database
            .get<HabitExecution>("habit_executions")
            .create((e) => {
              e.taskId = task.id;
              e.executionDate = targetDate;
              e.status = "done";
            });
          await task.update((t: Task) => {
            t.currentStreak = (t.currentStreak || 0) + 1;
          });
        }
      } else {
        await task.update(
          (t: Task) =>
            (t.status = isCompleted ? "in_progress" : "completed")
        );
      }
    });
  };

  let timeStr = null;
  if (!isRoutine && task.datetime) {
    const h = task.datetime.getHours();
    const m = task.datetime.getMinutes();
    if (h > 0 || m > 0)
      timeStr = `${h.toString().padStart(2, "0")}:${m
        .toString()
        .padStart(2, "0")}`;
  }

  return (
    <AnimatedTouchableOpacity
      layout={LinearTransition.springify().damping(18).stiffness(150)}
      style={[
        isRoutine ? styles.routineCard : styles.taskCard,
        {
          backgroundColor: isRoutine
            ? theme.colors.background
            : theme.colors.surfaceCard,
          borderColor: isRoutine
            ? theme.colors.borderLight
            : theme.colors.borderMain,
        },
        isCompleted && { opacity: 0.4 },
      ]}
      activeOpacity={0.7}
      onPress={() => onOpenOptions(task)}
    >
      <Animated.View
        style={[
          styles.priorityMarker,
          { backgroundColor: priorityColor },
          animatedMarkerStyle,
        ]}
      />
      <View style={styles.taskContent}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 6,
            gap: 8,
          }}
        >
          {isRoutine && <Repeat size={12} color={theme.colors.textSecondary} />}
          {!isRoutine && task.isDeadline && (
            <Animated.View style={animatedMarkerStyle}>
              <Clock size={12} color={theme.colors.p4} />
            </Animated.View>
          )}
          {goal && <Target size={12} color={theme.colors.p2} />}
          {task.isMaterial && <Folder size={12} color={theme.colors.p3} />}

          {owner && owner.id !== currentUserId && (
            <View style={{
              width: 14, height: 14, borderRadius: 7,
              backgroundColor: theme.colors.surfaceCard,
              borderWidth: 1, borderColor: theme.colors.p4,
              justifyContent: 'center', alignItems: 'center'
            }}>
              <Text style={{ fontSize: 7, fontWeight: 'bold', color: theme.colors.p4 }}>
                {owner.iconText || owner.username.substring(0, 2).toUpperCase()}
              </Text>
            </View>
          )}

          {task.groupId && (!owner || owner.id === currentUserId) && (
            <Users size={12} color={theme.colors.accentPrimary} />
          )}

          {timeStr && (
            <Text
              style={{
                fontSize: 10,
                fontWeight: "bold",
                color: theme.colors.textSecondary,
                fontFamily: "monospace",
              }}
            >
              {timeStr}
            </Text>
          )}
        </View>
        <Text style={[styles.taskTitle, { color: theme.colors.textPure }]}>
          {task.text}
        </Text>
        {isRoutine &&
          typeof task.currentStreak === "number" &&
          task.currentStreak > 0 && (
            <View
              style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}
            >
              <Text style={{ fontSize: 12, marginRight: 4 }}>🔥</Text>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "bold",
                  color: theme.colors.accentPrimary,
                }}
              >
                STREAK: {task.currentStreak}
              </Text>
            </View>
          )}
      </View>
      <TouchableOpacity
        style={[styles.checkboxContainer, isCheckboxDisabled && { opacity: 0.2 }]}
        onPress={toggleStatus}
        disabled={isCheckboxDisabled}
      >
        {isRoutine ? (
          isCompleted ? (
            <CheckCircle2 size={22} color={theme.colors.textSecondary} />
          ) : (
            <Circle size={22} color={theme.colors.textSecondary} />
          )
        ) : isCompleted ? (
          <CheckSquare size={22} color={theme.colors.textSecondary} />
        ) : (
          <Square size={22} color={theme.colors.textSecondary} />
        )}
      </TouchableOpacity>
    </AnimatedTouchableOpacity>
  );
};

const EnhancedTaskCard = withObservables(
  ["task", "currentDate"],
  ({ task, currentDate }: any) => {
    const startOfDay = new Date(currentDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(currentDate);
    endOfDay.setHours(23, 59, 59, 999);
    return {
      task,
      goal: task.goalId
        ? database.get<Goal>("goals").findAndObserve(task.goalId).pipe(catchError(() => of(null)))
        : of(null),
      owner: database.get<User>("users").findAndObserve(task.ownerId).pipe(catchError(() => of(null))),
      myExecutions: task.cron
        ? database
            .get<HabitExecution>("habit_executions")
            .query(
              Q.where("task_id", task.id),
              Q.where(
                "execution_date",
                Q.between(startOfDay.getTime(), endOfDay.getTime())
              )
            )
            .observe()
        : of([]),
    };
  }
)(TaskCard as any);

const ScheduleList = ({
  tasks,
  currentDate,
  theme,
  onOpenOptions,
  searchQuery,
  currentUserId,
}: any) => {
  const scheduleBlocks = useMemo(() => {
    const blocks = [
      { id: "morning", title: "01 // УТРО", tasks: [] as Task[], routines: [] as Task[] },
      { id: "afternoon", title: "02 // ДЕНЬ", tasks: [] as Task[], routines: [] as Task[] },
      { id: "evening", title: "03 // ВЕЧЕР", tasks: [] as Task[], routines: [] as Task[] },
      { id: "anytime", title: "04 // ЛЮБОЕ ВРЕМЯ", tasks: [] as Task[], routines: [] as Task[] },
    ];

    const currentDayNum = currentDate.getDay();
    const startOfViewedDay = new Date(currentDate);
    startOfViewedDay.setHours(0, 0, 0, 0);
    const endOfViewedDay = new Date(currentDate);
    endOfViewedDay.setHours(23, 59, 59, 999);
    const actualToday = new Date();
    actualToday.setHours(0, 0, 0, 0);
    const isViewingActualToday =
      startOfViewedDay.getTime() === actualToday.getTime();

    tasks.forEach((task: Task) => {
      if (
        searchQuery &&
        !task.text.toLowerCase().includes(searchQuery.toLowerCase())
      )
        return;

      const isRoutine = task.cron !== null;

      if (isRoutine) {
        let isScheduledToday = false;
        if (task.cron === "every") isScheduledToday = true;
        else if (task.cron) {
          const parts = task.cron.split(" ");
          if (parts.length === 5) {
            const days = parts[4].split(",");
            if (days.includes(currentDayNum.toString()))
              isScheduledToday = true;
          }
        }
        if (!isScheduledToday) return;
      } else {
        if (!task.datetime) return;

        const taskTimeStart = new Date(task.datetime).setHours(0, 0, 0, 0);
        const viewedTimeStart = startOfViewedDay.getTime();
        const actualTimeStart = actualToday.getTime();

        let isExactlyThisDay = taskTimeStart === viewedTimeStart && !task.isDeadline;
        let isOverdue = taskTimeStart < actualTimeStart && task.status === "in_progress";
        let isDeadlineActive = false;

        if (task.isDeadline && task.status === "in_progress") {
            const createdAtTime = task.createdAt?.getTime() || actualToday.getTime();
            const createdStart = new Date(createdAtTime);
            createdStart.setHours(0, 0, 0, 0);
            if (viewedTimeStart >= createdStart.getTime() && viewedTimeStart <= taskTimeStart) {
                isDeadlineActive = true;
            }
        }

        if (!isExactlyThisDay && !isDeadlineActive && !(isViewingActualToday && isOverdue)) return;
      }

      const tz = task.timeZone || "anytime";
      const block = blocks.find((b) => b.id === tz) || blocks[3];
      if (isRoutine) block.routines.push(task);
      else block.tasks.push(task);
    });

    blocks.forEach((b) => {
      b.tasks.sort((t1, t2) => (t2.quadrant || 1) - (t1.quadrant || 1));
      b.routines.sort((t1, t2) => (t2.quadrant || 1) - (t1.quadrant || 1));
    });

    return blocks;
  }, [tasks, currentDate, searchQuery]);

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {scheduleBlocks.map((block) => (
        <View key={block.id} style={styles.timeBlock}>
          <View style={styles.blockHeader}>
            <Text style={[styles.blockTitle, { color: theme.colors.textPure }]}>
              {block.title}
            </Text>
            <View
              style={[styles.blockLine, { backgroundColor: theme.colors.borderLight }]}
            />
          </View>
          {block.tasks.length === 0 && block.routines.length === 0 ? (
            <View
              style={[styles.emptyState, { borderColor: theme.colors.borderMain }]}
            >
              <Text
                style={[
                  styles.emptyStateText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                NO SCHEDULED DATA
              </Text>
            </View>
          ) : (
            <View style={styles.tasksContainer}>
              {block.tasks.map((task: Task) => (
                <EnhancedTaskCard
                  key={task.id}
                  task={task}
                  isRoutine={false}
                  theme={theme}
                  onOpenOptions={onOpenOptions}
                  currentDate={currentDate}
                  currentUserId={currentUserId}
                />
              ))}
            </View>
          )}
          {block.routines.length > 0 && (
            <View
              style={[
                styles.routinesBlock,
                {
                  backgroundColor: theme.colors.surfaceCard + "80",
                  borderColor: theme.colors.borderMain,
                },
              ]}
            >
              <Text
                style={[
                  styles.routinesTitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                ROUTINES
              </Text>
              {block.routines.map((routine: Task) => (
                <EnhancedTaskCard
                  key={routine.id}
                  task={routine}
                  isRoutine={true}
                  currentDate={currentDate}
                  theme={theme}
                  onOpenOptions={onOpenOptions}
                  currentUserId={currentUserId}
                />
              ))}
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
};

const EnhancedScheduleList = withObservables(
  ["date", "currentUserId"],
  ({ date, currentUserId }: any) => {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return {
      tasks: database
        .get<Task>("tasks")
        .query(
            Q.or(
              Q.where("owner_id", currentUserId),
              Q.where("owner_id", null)
            ),
            Q.or(
              Q.where("is_deadline", true),
              Q.and(
                Q.where("is_deadline", false),
                Q.where("datetime", Q.between(startOfDay.getTime(), endOfDay.getTime()))
              ),
              Q.and(
                Q.where("status", "in_progress"),
                Q.where("is_deadline", false),
                Q.where("datetime", Q.lt(startOfDay.getTime()))
              ),
              Q.where("cron", Q.notEq(null))
            )
        )
        .observeWithColumns([
          "time_zone",
          "status",
          "text",
          "description",
          "quadrant",
        ]),
    };
  }
)(ScheduleList as any);

export default function ProtocolScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || null;

  const [centerDate, setCenterDate] = useState(new Date());
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const [quickEditTask, setQuickEditTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editZone, setEditZone] = useState("ANYTIME");

  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [manageTask, setManageTask] = useState<Task | null>(null);
  const [manageAssigneeIds, setManageAssigneeIds] = useState<string[]>([]);

  const isOriginalOwner = false;

  useFocusEffect(
    useCallback(() => {
      const checkAndResetStreaks = async () => {
        try {
          const routines = await database
            .get<Task>("tasks")
            .query(
              Q.where("cron", Q.notEq(null)),
              Q.where("current_streak", Q.gt(0))
            )
            .fetch();
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const updates: any[] = [];
          for (const routine of routines) {
            let d = new Date(today);
            d.setDate(d.getDate() - 1);
            let lastScheduledDate = null;
            for (let i = 0; i < 7; i++) {
              let isScheduled = false;
              if (routine.cron === "every") isScheduled = true;
              else if (routine.cron) {
                const parts = routine.cron.split(" ");
                if (parts.length === 5) {
                  const days = parts[4].split(",");
                  if (days.includes(d.getDay().toString())) isScheduled = true;
                }
              }
              if (isScheduled) {
                lastScheduledDate = new Date(d);
                break;
              }
              d.setDate(d.getDate() - 1);
            }
            const createdAtStart = new Date(routine.createdAt);
            createdAtStart.setHours(0, 0, 0, 0);
            if (
              lastScheduledDate &&
              lastScheduledDate.getTime() >= createdAtStart.getTime()
            ) {
              const pastExecs = await database
                .get<HabitExecution>("habit_executions")
                .query(
                  Q.where("task_id", routine.id),
                  Q.where("execution_date", lastScheduledDate.getTime()),
                  Q.where("status", "done")
                )
                .fetch();
              if (pastExecs.length === 0) {
                const todayExecs = await database
                  .get<HabitExecution>("habit_executions")
                  .query(
                    Q.where("task_id", routine.id),
                    Q.where("execution_date", today.getTime()),
                    Q.where("status", "done")
                  )
                  .fetch();
                updates.push(
                  routine.prepareUpdate((t) => {
                    t.currentStreak = todayExecs.length > 0 ? 1 : 0;
                  })
                );
              }
            }
          }
          if (updates.length > 0) {
            await database.write(async () => {
              await database.batch(...updates);
            });
          }
        } catch (e) {
          console.error("Streak check error", e);
        }
      };
      checkAndResetStreaks();
    }, [])
  );

  const visibleDates = useMemo(() => {
    const dates = [];
    for (let i = -2; i <= 2; i++) {
      const d = new Date(centerDate);
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, [centerDate]);

  const handleSendToInbox = async () => {
    if (!selectedTask) return;
    await database.write(async () => {
      await selectedTask.update((t) => {
        t.datetime = null;
        t.timeZone = null;
        t.cron = null;
        t.status = "in_progress";
      });
    });
    setSelectedTask(null);
  };

  const handleDelete = async () => {
    if (!selectedTask) return;
    await database.write(async () => await selectedTask.markAsDeleted());
    setSelectedTask(null);
  };

  const handleStartFocus = () => {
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
    setEditZone(
      selectedTask.timeZone ? selectedTask.timeZone.toUpperCase() : "ANYTIME"
    );
    setQuickEditTask(selectedTask);
    setSelectedTask(null);
  };

  const saveQuickEdit = async () => {
    if (!quickEditTask || editTitle.trim() === "") return;
    try {
      await database.write(async () => {
        await quickEditTask.update((t) => {
          t.text = editTitle;
          t.timeZone = editZone === "ANYTIME" ? null : editZone.toLowerCase();
        });
      });
    } catch (e) {
      console.error(e);
    }
    setQuickEditTask(null);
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
        uuid = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0,
            v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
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
              placeholder="Поиск задач..."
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
              ACTIVE PROTOCOL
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

      <View style={styles.dateRibbonContainer}>
        <View style={styles.dateRibbon}>
          {visibleDates.map((dateObj, index) => {
            const isCenter = index === 2;
            const dayName = dateObj
              .toLocaleDateString("en-US", { weekday: "short" })
              .toUpperCase();
            const dayNum = dateObj.getDate().toString().padStart(2, "0");
            return (
              <TouchableOpacity
                key={dateObj.toISOString()}
                style={[
                  styles.dateItem,
                  isCenter
                    ? { backgroundColor: theme.colors.accentPrimary + "E6" }
                    : {
                        backgroundColor: theme.colors.surfaceCard,
                        borderColor: theme.colors.borderLight,
                        borderWidth: 1,
                      },
                ]}
                onPress={() => setCenterDate(dateObj)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dateDay,
                    {
                      color: isCenter ? "#141218" : theme.colors.textSecondary,
                    },
                  ]}
                >
                  {dayName}
                </Text>
                <Text
                  style={[
                    styles.dateNumber,
                    { color: isCenter ? "#141218" : theme.colors.textPure },
                  ]}
                >
                  {dayNum}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <EnhancedScheduleList
        date={centerDate}
        currentDate={centerDate}
        theme={theme}
        onOpenOptions={setSelectedTask}
        currentUserId={currentUserId}
        searchQuery={searchQuery}
      />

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
                TASK OPTIONS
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
                  marginBottom: 24,
                }}
              >
                {selectedTask?.text}
              </Text>

              {selectedTask && (
                <EnhancedParticipantsBlock
                  task={selectedTask}
                  theme={theme}
                  currentUserId={currentUserId}
                  currentDate={centerDate}
                  onManage={handleOpenManage}
                />
              )}

              <View style={{ gap: 12 }}>
                {!selectedTask?.cron && (
                  <TouchableOpacity
                    style={[
                      styles.btnPrimary,
                      { backgroundColor: theme.colors.accentPrimary },
                    ]}
                    onPress={handleStartFocus}
                  >
                    <Play size={20} color="#141218" fill="#141218" />
                    <Text style={{ color: "#141218", fontWeight: "bold" }}>
                      НАЧАТЬ (ТАЙМЕР)
                    </Text>
                  </TouchableOpacity>
                )}

                {isOriginalOwner ? (
                  <>
                    <TouchableOpacity
                      style={[
                        styles.btnSecondary,
                        {
                          backgroundColor: theme.colors.surfaceCard,
                          borderColor: theme.colors.borderMain,
                        },
                      ]}
                      onPress={openQuickEdit}
                    >
                      <Edit2 size={20} color={theme.colors.textPure} />
                      <Text
                        style={{
                          color: theme.colors.textPure,
                          fontWeight: "bold",
                        }}
                      >
                        БЫСТРОЕ ИЗМЕНЕНИЕ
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
                      onPress={handleSendToInbox}
                    >
                      <Inbox size={20} color={theme.colors.textPure} />
                      <Text
                        style={{
                          color: theme.colors.textPure,
                          fontWeight: "bold",
                        }}
                      >
                        ВЕРНУТЬ В ИНБОКС
                      </Text>
                    </TouchableOpacity>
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
                  </>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.btnSecondary,
                      {
                        backgroundColor: theme.colors.surfaceCard,
                        borderColor: theme.colors.borderMain,
                      },
                    ]}
                    onPress={handleSendToInbox}
                  >
                    <Inbox size={20} color={theme.colors.textPure} />
                    <Text
                      style={{
                        color: theme.colors.textPure,
                        fontWeight: "bold",
                      }}
                    >
                      ОТЛОЖИТЬ В ИНБОКС
                    </Text>
                  </TouchableOpacity>
                )}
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
        <View style={styles.modalOverlay}>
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
                QUICK EDIT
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
            <Text
              style={[
                styles.zoneLabel,
                { color: theme.colors.accentPrimary },
              ]}
            >
              ASSIGN TIME ZONE
            </Text>
            <View style={styles.zoneGrid}>
              {["MORNING", "AFTERNOON", "EVENING", "ANYTIME"].map((zone) => {
                const isSelected = editZone === zone;
                return (
                  <TouchableOpacity
                    key={zone}
                    style={[
                      styles.zoneBtn,
                      isSelected
                        ? { backgroundColor: theme.colors.accentPrimary }
                        : {
                            backgroundColor: theme.colors.surfaceCard,
                            borderColor: theme.colors.borderMain,
                          },
                    ]}
                    onPress={() => setEditZone(zone)}
                  >
                    <Text
                      style={[
                        styles.zoneBtnText,
                        {
                          color: isSelected ? "#141218" : theme.colors.textPure,
                        },
                      ]}
                    >
                      {zone}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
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
                UPDATE
              </Text>
            </TouchableOpacity>
          </View>
        </View>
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
  dateRibbonContainer: {
    marginBottom: 24,
  },
  dateRibbon: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  dateItem: {
    width: "18%",
    aspectRatio: 0.8,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  dateDay: {
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 4,
  },
  dateNumber: {
    fontSize: 22,
    fontWeight: "bold",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  timeBlock: {
    marginBottom: 32,
  },
  blockHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  blockTitle: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 2,
  },
  blockLine: {
    flex: 1,
    height: 1,
    marginLeft: 16,
  },
  tasksContainer: {
    gap: 12,
  },
  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 72,
  },
  routineCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    minHeight: 64,
    marginBottom: 8,
  },
  priorityMarker: {
    width: 3,
    height: "70%",
    borderRadius: 2,
    marginRight: 16,
  },
  taskContent: {
    flex: 1,
    marginRight: 12,
    justifyContent: "center",
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 20,
  },
  checkboxContainer: {
    padding: 4,
  },
  emptyState: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyStateText: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  routinesBlock: {
    marginTop: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  routinesTitle: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 12,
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
    marginBottom: 24,
  },
  zoneLabel: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 16,
  },
  zoneGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 32,
  },
  zoneBtn: {
    flex: 1,
    minWidth: "45%",
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  zoneBtnText: {
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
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
