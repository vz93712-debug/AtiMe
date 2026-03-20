import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { Target, Flag, ChevronRight, Crown } from "lucide-react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { of } from "rxjs";

import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import Goal from "../../database/models/Goal";
import Task from "../../database/models/Task";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

const GoalCard = ({
  goal,
  tasks,
  theme,
  onPress,
  currentUserIcon,
  currentUserId,
}: {
  goal: Goal;
  tasks: Task[];
  theme: any;
  onPress: (id: string) => void;
  currentUserIcon: string;
  currentUserId: string;
}) => {
  // Безопасный подсчет (если tasks еще не подгрузились)
  const safeTasks = tasks || [];
  const totalTasks = safeTasks.length;
  const completedTasks = safeTasks.filter((t) => t.status === "completed").length;
  const progressPercent =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  // Пока хардкодим отображение себя как владельца (в будущем можно вытаскивать реальных GoalMembers)
  const collaborators = [
    { id: currentUserId, name: "You", avatar: currentUserIcon, role: "owner" },
  ];

  return (
    <AnimatedTouchableOpacity
      layout={LinearTransition.springify().damping(18).stiffness(150)}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surfaceCard,
          borderColor: theme.colors.borderMain,
        },
      ]}
      activeOpacity={0.8}
      onPress={() => onPress(goal.id)}
    >
      <View style={styles.cardHeader}>
        <Text
          style={[styles.cardTitle, { color: theme.colors.textPure }]}
          numberOfLines={2}
        >
          {goal.text}
        </Text>
        <ChevronRight size={20} color={theme.colors.textSecondary} />
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.avatarStack}>
          {collaborators.map((member, index) => {
            const isOwner = member.role === "owner";
            return (
              <View
                key={member.id}
                style={[
                  styles.collabAvatar,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: isOwner
                      ? theme.colors.accentPrimary
                      : theme.colors.borderLight,
                    marginLeft: index > 0 ? -8 : 0,
                    zIndex: 10 - index,
                  },
                ]}
              >
                {isOwner && (
                  <View
                    style={[
                      styles.crownBadge,
                      { backgroundColor: theme.colors.accentPrimary },
                    ]}
                  >
                    <Crown size={8} color="#141218" />
                  </View>
                )}
                <Text
                  style={{
                    fontSize: 9,
                    fontWeight: "bold",
                    color: isOwner
                      ? theme.colors.accentPrimary
                      : theme.colors.textSecondary,
                  }}
                >
                  {member.avatar}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressLabelRow}>
            <Text
              style={[
                styles.progressLabel,
                { color: theme.colors.textSecondary },
              ]}
            >
              PROGRESS
            </Text>
            <Text
              style={[
                styles.progressPercent,
                { color: theme.colors.accentPrimary },
              ]}
            >
              {progressPercent}%
            </Text>
          </View>
          <View
            style={[
              styles.progressTrack,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.borderLight,
              },
            ]}
          >
            <Animated.View
              style={[
                styles.progressFill,
                {
                  backgroundColor: theme.colors.accentPrimary,
                  width: `${progressPercent}%`,
                },
              ]}
            />
          </View>
        </View>
      </View>
    </AnimatedTouchableOpacity>
  );
};

// Реактивно подписываемся на саму цель и на все её задачи (чтобы обновлять прогресс-бар)
const EnhancedGoalCard = withObservables(
  ["goal"],
  ({ goal }: { goal: Goal }) => ({
    goal,
    // Если по какой-то причине relation tasks не определен, возвращаем пустой массив
    tasks: goal.tasks ? goal.tasks.observeWithColumns(["status"]) : of([]),
  })
)(GoalCard as any);

const GoalsList = ({
  goals,
  activeTab,
  theme,
  onOpenGoal,
  currentUserIcon,
  currentUserId,
}: {
  goals: Goal[];
  activeTab: string;
  theme: any;
  onOpenGoal: (id: string) => void;
  currentUserIcon: string;
  currentUserId: string;
}) => {
  if (goals.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Flag
          size={48}
          color={theme.colors.textSecondary}
          style={{ opacity: 0.3, marginBottom: 24 }}
        />
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          NO {activeTab === "active" ? "ACTIVE" : "COMPLETED"} PROTOCOLS //
          {"\n"}
          ВЫ НЕ ЗАДАЛИ СТРАТЕГИЧЕСКИХ ЦЕЛЕЙ
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {goals.map((goal) => (
        <EnhancedGoalCard
          key={goal.id}
          goal={goal}
          theme={theme}
          onPress={onOpenGoal}
          currentUserIcon={currentUserIcon}
          currentUserId={currentUserId}
        />
      ))}
    </ScrollView>
  );
};

// Подписываемся на коллекцию goals в зависимости от активного таба
const EnhancedGoalsList = withObservables(
  ["activeTab"],
  ({ activeTab }: { activeTab: string }) => ({
    goals: database
      .get<Goal>("goals")
      .query(Q.where("is_completed", activeTab === "completed"))
      .observe(),
  })
)(GoalsList);

export default function GoalsScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const { user } = useAuthStore();

  const currentUserId = (user as any)?.id || "u1";
  const currentUserIcon =
    (user as any)?.icon_text ||
    (user as any)?.username?.substring(0, 2).toUpperCase() ||
    "??";

  const [activeTab, setActiveTab] = useState<"active" | "completed">("active");

  const handleOpenGoal = (goalId: string) => {
    router.push(`/goal/${goalId}`);
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Target
            size={24}
            color={theme.colors.accentPrimary}
            style={{ marginRight: 12 }}
          />
          <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
            STRATEGIC TARGETS
          </Text>
        </View>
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
            style={[styles.avatarText, { color: theme.colors.textSecondary }]}
          >
            {currentUserIcon}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{ paddingHorizontal: 20, paddingBottom: 24 }}>
        <View
          style={[
            styles.toggleContainer,
            { borderColor: theme.colors.borderMain },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              activeTab === "active" && {
                backgroundColor: theme.colors.accentPrimary,
              },
            ]}
            onPress={() => setActiveTab("active")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.toggleText,
                {
                  color:
                    activeTab === "active"
                      ? "#141218"
                      : theme.colors.textSecondary,
                },
              ]}
            >
              ACTIVE
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              activeTab === "completed" && {
                backgroundColor: theme.colors.accentPrimary,
              },
            ]}
            onPress={() => setActiveTab("completed")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.toggleText,
                {
                  color:
                    activeTab === "completed"
                      ? "#141218"
                      : theme.colors.textSecondary,
                },
              ]}
            >
              COMPLETED
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <EnhancedGoalsList
        activeTab={activeTab}
        theme={theme}
        onOpenGoal={handleOpenGoal}
        currentUserIcon={currentUserIcon}
        currentUserId={currentUserId}
      />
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
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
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
  toggleContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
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
    fontFamily: "monospace",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 80,
  },
  emptyText: {
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
    textAlign: "center",
    lineHeight: 20,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  cardTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "bold",
    lineHeight: 26,
    paddingRight: 16,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  avatarStack: {
    flexDirection: "row",
    alignItems: "center",
  },
  collabAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  crownBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 14,
    height: 14,
    borderRadius: 7,
    justifyContent: "center",
    alignItems: "center",
  },
  progressContainer: {
    flex: 1,
    marginLeft: 24,
  },
  progressLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  progressPercent: {
    fontSize: 11,
    fontWeight: "bold",
    fontFamily: "monospace",
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    borderWidth: 0.5,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
});
