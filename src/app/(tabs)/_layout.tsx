import React, { useState } from "react";
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { Tabs, useRouter } from "expo-router";
import {
  Clock,
  Inbox,
  Plus,
  Target,
  Folder,
  X as CloseIcon,
  Play,
  Edit2,
  Trash2,
  CheckCircle2,
} from "lucide-react-native";

// WATERMELON DB
import { database } from "../../database";
import Task from "../../database/models/Task";
import UserSettings from "../../database/models/UserSettings";

import { useThemeStore } from "../../store/themeStore";
import { useUiStore } from "../../store/uiStore";
import { useAuthStore } from "../../store/authStore";

const CustomTabBar = ({
  state,
  navigation,
  theme,
  onFabPress,
  onFabLongPress,
}: any) => {
  const currentRoute = state.routes[state.index].name;

  const TabItem = ({
    name,
    icon: Icon,
    label,
  }: {
    name: string;
    icon: any;
    label: string;
  }) => {
    const isFocused = currentRoute === name;
    return (
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigation.navigate(name)}
        activeOpacity={0.7}
      >
        <Icon
          size={24}
          color={
            isFocused ? theme.colors.accentPrimary : theme.colors.textSecondary
          }
        />
        <Text
          style={[
            styles.tabLabel,
            {
              color: isFocused
                ? theme.colors.accentPrimary
                : theme.colors.textSecondary,
            },
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.tabBarContainer,
        {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.borderMain,
        },
      ]}
    >
      <View style={styles.tabBarInner}>
        <TabItem name="index" icon={Clock} label="Home" />
        <TabItem name="inbox" icon={Inbox} label="Inbox" />
        <View style={{ width: 60 }} />
        <TabItem name="goals" icon={Target} label="Goals" />
        <TabItem name="knowledge" icon={Folder} label="Knowledge" />
      </View>
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.colors.accentPrimary }]}
        onPress={onFabPress}
        onLongPress={onFabLongPress}
        activeOpacity={0.8}
      >
        <Plus size={32} color="#141218" />
      </TouchableOpacity>
    </View>
  );
};

export default function TabsLayout() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const [activeTabName, setActiveTabName] = useState("index");

  // Достаем актуального пользователя
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || null;

  const {
    isQuickAddOpen,
    closeQuickAdd,
    openQuickAdd,
    taskOptionsData,
    closeTaskOptions,
  } = useUiStore();

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [selectedZone, setSelectedZone] = useState("MORNING");

  const [isEditMode, setIsEditMode] = useState(false);
  const [editContext, setEditContext] = useState<any>(null);

  const handleCloseQuickAdd = () => {
    setIsEditMode(false);
    setEditContext(null);
    setNewTaskTitle("");
    closeQuickAdd();
  };

  const handleFabPress = () => {
    if (activeTabName === "index") {
      setIsEditMode(false);
      setEditContext(null);
      setNewTaskTitle("");
      setSelectedZone("MORNING");
      openQuickAdd();
    } else if (activeTabName === "goals") {
      router.push("/goal/new");
    } else if (activeTabName === "knowledge") {
      router.push("/knowledge/new");
    } else {
      router.push("/wizard");
    }
  };

  const handleFabLongPress = () => {
    router.push("/wizard");
  };

  const handleSaveTask = async () => {
    if (newTaskTitle.trim() === "") return;

    const mappedZone = selectedZone === "ANYTIME" ? null : selectedZone.toLowerCase();
    const finalDate = new Date();
    finalDate.setHours(0, 0, 0, 0);

    try {
      // Достаем приоритет из настроек
      const settings = await database.get<UserSettings>("user_settings").query().fetch();
      const defaultQuadrant = settings.length > 0 ? settings[0].defaultQuadrant : 4;

      if (isEditMode && editContext) {
        await database.write(async () => {
          const task = await database.get<Task>("tasks").find(editContext.id);
          await task.update((t) => {
            t.text = newTaskTitle;
            t.timeZone = mappedZone;
          });
        });
      } else {
        await database.write(async () => {
          await database.get<Task>("tasks").create((t) => {
            t.text = newTaskTitle;
            t.description = null; // ✅ Заменили "" на null
            t.status = "in_progress";
            t.ownerId = currentUserId; // ✅ Ставим живой ID
            t.isMaterial = false;
            t.isDeadline = false;
            t.datetime = finalDate;
            t.timeZone = mappedZone;
            t.quadrant = defaultQuadrant; // ✅ Умный приоритет
            t.cron = null;
          });
        });
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert("Ошибка", `Не удалось сохранить задачу: ${error.message}`);
    }

    handleCloseQuickAdd();
  };

  const handleOpenEdit = () => {
    if (!taskOptionsData) return;

    setEditContext(taskOptionsData);
    setNewTaskTitle(taskOptionsData.title || "");
    setSelectedZone(taskOptionsData.blockTitle || "MORNING");
    setIsEditMode(true);

    closeTaskOptions();
    openQuickAdd();
  };

  const handleDelete = () => {
    if (!taskOptionsData) return;
    Alert.alert("Удалить элемент?", "Это действие нельзя отменить.", [
      { text: "Отмена", style: "cancel" },
      {
        text: "Удалить",
        style: "destructive",
        onPress: async () => {
          try {
            await database.write(async () => {
              const task = await database
                .get<Task>("tasks")
                .find(taskOptionsData.id);
              await task.markAsDeleted();
            });
            closeTaskOptions();
          } catch (error) {
            console.error(error);
            Alert.alert("Ошибка", "Не удалось удалить задачу");
          }
        },
      },
    ]);
  };

  const handleStartFocus = () => {
    if (!taskOptionsData) return;
    closeTaskOptions();
    router.push({
      pathname: "/focus",
      params: {
        taskTitle: taskOptionsData.title,
        taskId: taskOptionsData.id,
        blockId: taskOptionsData.blockId,
        itemType: taskOptionsData.type,
      },
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Tabs
        tabBar={(props) => (
          <CustomTabBar
            {...props}
            theme={theme}
            onFabPress={handleFabPress}
            onFabLongPress={handleFabLongPress}
          />
        )}
        screenOptions={{ headerShown: false }}
        screenListeners={{
          state: (e) => {
            const name = e.data?.state?.routes[e.data.state.index]?.name;
            if (name) setActiveTabName(name);
          },
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="inbox" options={{ href: null } as any} />
        <Tabs.Screen name="goals" options={{ href: null } as any} />
        <Tabs.Screen name="knowledge" options={{ href: null } as any} />
      </Tabs>

      {/* QUICK ADD / EDIT MODAL */}
      <Modal
        visible={isQuickAddOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={handleCloseQuickAdd}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={handleCloseQuickAdd}
          />

          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.background },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text
                style={[styles.sheetTitle, { color: theme.colors.textPure }]}
              >
                {isEditMode ? "EDIT TASK" : "QUICK ADD"}
              </Text>
              <TouchableOpacity onPress={handleCloseQuickAdd}>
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
              value={newTaskTitle}
              onChangeText={setNewTaskTitle}
              autoFocus
            />

            <Text
              style={[styles.zoneLabel, { color: theme.colors.accentPrimary }]}
            >
              ASSIGN TIME ZONE (TODAY)
            </Text>
            <View style={styles.zoneGrid}>
              {["MORNING", "AFTERNOON", "EVENING", "ANYTIME"].map((zone) => {
                const isSelected = selectedZone === zone;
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
                    onPress={() => setSelectedZone(zone)}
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
                  opacity: newTaskTitle.trim() === "" ? 0.5 : 1,
                },
              ]}
              disabled={newTaskTitle.trim() === ""}
              onPress={handleSaveTask}
            >
              <Text style={[styles.saveBtnText, { color: "#141218" }]}>
                {isEditMode ? "UPDATE" : "SAVE"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* TASK/ROUTINE OPTIONS */}
      <Modal
        visible={!!taskOptionsData}
        transparent={true}
        animationType="slide"
        onRequestClose={closeTaskOptions}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={closeTaskOptions}
          />

          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.background, maxHeight: "85%" },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text
                style={[styles.sheetTitle, { color: theme.colors.textPure }]}
              >
                {taskOptionsData?.type === "routine"
                  ? "ROUTINE OPTIONS"
                  : "TASK OPTIONS"}
              </Text>
              <TouchableOpacity onPress={closeTaskOptions}>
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
                  fontSize: 16,
                  fontWeight: "bold",
                  marginBottom: 20,
                }}
              >
                {taskOptionsData?.title}
              </Text>

              {taskOptionsData?.isShared && (
                <View
                  style={[
                    styles.participantsBox,
                    {
                      backgroundColor: theme.colors.surfaceCard,
                      borderColor: theme.colors.borderMain,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.participantsTitle,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    PARTICIPANTS (3)
                  </Text>
                  <View style={styles.userRow}>
                    <View
                      style={[
                        styles.userAvatar,
                        { borderColor: theme.colors.p1 },
                      ]}
                    >
                      <Text
                        style={{
                          color: theme.colors.p1,
                          fontSize: 10,
                          fontWeight: "bold",
                        }}
                      >
                        VZ
                      </Text>
                    </View>
                    <View style={styles.userInfo}>
                      <Text
                        style={[
                          styles.userName,
                          { color: theme.colors.textPure },
                        ]}
                      >
                        Vladimir Z. (You)
                      </Text>
                      <Text
                        style={[styles.userRole, { color: theme.colors.p1 }]}
                      >
                        OWNER // COMPLETED
                      </Text>
                    </View>
                    <CheckCircle2 size={20} color={theme.colors.p1} />
                  </View>
                </View>
              )}

              <View style={{ gap: 12 }}>
                <TouchableOpacity
                  style={[
                    styles.btnPrimary,
                    { backgroundColor: theme.colors.accentPrimary },
                  ]}
                  onPress={handleStartFocus}
                >
                  <Play size={20} color="#141218" />
                  <Text style={{ color: "#141218", fontWeight: "bold" }}>
                    НАЧАТЬ ВЫПОЛНЕНИЕ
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
                  onPress={async () => {
                    try {
                      await database.write(async () => {
                        const task = await database
                          .get<Task>("tasks")
                          .find(taskOptionsData.id);
                        await task.update((t) => {
                          t.datetime = null;
                          t.timeZone = null;
                          t.cron = null;
                          t.status = "in_progress";
                        });
                      });
                      closeTaskOptions();
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                >
                  <Inbox size={20} color={theme.colors.textPure} />
                  <Text
                    style={{ color: theme.colors.textPure, fontWeight: "bold" }}
                  >
                    В ИНБОКС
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
                  onPress={handleOpenEdit}
                >
                  <Edit2 size={20} color={theme.colors.textPure} />
                  <Text
                    style={{ color: theme.colors.textPure, fontWeight: "bold" }}
                  >
                    ИЗМЕНИТЬ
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
                    УДАЛИТЬ
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: 80,
    borderTopWidth: 1,
  },
  tabBarInner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: "100%",
    paddingHorizontal: 16,
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    width: 60,
    height: 60,
  },
  tabLabel: { fontSize: 10, marginTop: 4, fontWeight: "600" },
  fab: {
    position: "absolute",
    top: -20,
    alignSelf: "center",
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
  },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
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
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 12, fontWeight: "bold", letterSpacing: 2 },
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
  zoneBtnText: { fontSize: 11, fontWeight: "bold", letterSpacing: 1 },
  saveBtn: { padding: 16, borderRadius: 12, alignItems: "center" },
  saveBtnText: { fontSize: 14, fontWeight: "bold", letterSpacing: 1 },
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
  userInfo: { flex: 1 },
  userName: { fontSize: 14, fontWeight: "500", marginBottom: 2 },
  userRole: { fontSize: 9, fontWeight: "bold", letterSpacing: 1 },
});
