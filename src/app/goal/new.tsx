import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView, Modal } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, X, Calendar, Users, ChevronRight, ArrowRight, ChevronUp, ChevronDown, CheckSquare, Square } from "lucide-react-native";
import { withObservables } from "@nozbe/watermelondb/react";
import { database } from "../../database";
import User from "../../database/models/User";
import { useThemeStore } from "../../store/themeStore";
import { useGoalWizardStore } from "../../store/goalWizardStore";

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
                borderColor: isSelected ? theme.colors.p4 : theme.colors.borderMain
              }
            ]}
            onPress={() => onToggle(u.id)}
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

const EnhancedFriendPicker = withObservables([], () => ({
  users: database.get<User>("users").query().observe()
}))(FriendPickerList as any);

export default function GoalWizardStep1() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  const { title, deadline, assigneeIds, setField, toggleAssignee, resetWizard } = useGoalWizardStore();

  const [isDeadlineModalOpen, setIsDeadlineModalOpen] = useState(false);
  const [isFriendModalOpen, setIsFriendModalOpen] = useState(false);

  const [tempDeadDate, setTempDeadDate] = useState<Date>(new Date(new Date().setDate(new Date().getDate() + 1)));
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
    router.navigate("/(tabs)/goals");
  };

  const handleNext = () => {
    if (!title.trim()) return;
    router.push("/goal/structure");
  };

  const saveDeadline = () => {
    const finalDate = new Date(tempDeadDate);
    finalDate.setHours(tempDeadHours, tempDeadMins, 0, 0);
    setField("deadline", finalDate);
    setIsDeadlineModalOpen(false);
  };

  const removeDeadline = () => {
    setField("deadline", null);
    setIsDeadlineModalOpen(false);
  };

  const changeTime = (type: "h" | "m", dir: number) => {
    if (type === "h") setTempDeadHours((prev) => (prev + dir + 24) % 24);
    if (type === "m") setTempDeadMins((prev) => (prev + dir * 5 + 60) % 60);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>NEW TARGET // STEP 1/2</Text>
        <TouchableOpacity onPress={handleClose} style={styles.iconBtn}>
          <X size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <TextInput
          style={[styles.hugeInput, { color: theme.colors.textPure }]}
          placeholder="Название цели..."
          placeholderTextColor={theme.colors.textSecondary}
          value={title}
          onChangeText={(val) => setField("title", val)}
          multiline
          autoFocus
        />

        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>PARAMETERS</Text>

        <TouchableOpacity style={[styles.paramCard, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]} activeOpacity={0.7} onPress={() => setIsDeadlineModalOpen(true)}>
          <View style={[styles.iconBox, { borderColor: theme.colors.borderLight }]}>
            <Calendar size={20} color={theme.colors.textPure} />
          </View>
          <View style={styles.paramInfo}>
            <Text style={[styles.paramTitle, { color: theme.colors.textPure }]}>Set Deadline</Text>
            <Text style={[styles.paramSub, { color: deadline ? theme.colors.accentPrimary : theme.colors.textSecondary }]}>
              {deadline ? `${deadline.toLocaleDateString()} ${deadline.getHours()}:${deadline.getMinutes().toString().padStart(2, "0")}` : "OPTIONAL"}
            </Text>
          </View>
          <ChevronRight size={20} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.paramCard, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]} activeOpacity={0.7} onPress={() => setIsFriendModalOpen(true)}>
          <View style={[styles.iconBox, { borderColor: theme.colors.borderLight }]}>
            <Users size={20} color={theme.colors.textPure} />
          </View>
          <View style={styles.paramInfo}>
            <Text style={[styles.paramTitle, { color: theme.colors.textPure }]}>Assign Team / Friends</Text>
            <Text style={[styles.paramSub, { color: assigneeIds.length > 0 ? theme.colors.p4 : theme.colors.textSecondary }]}>
              {assigneeIds.length > 0 ? `${assigneeIds.length} PARTICIPANTS SELECTED` : "SOLO GOAL (OPTIONAL)"}
            </Text>
          </View>
          <ChevronRight size={20} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.nextBtn, { backgroundColor: theme.colors.accentPrimary, opacity: title.trim() ? 1 : 0.5 }]} disabled={!title.trim()} onPress={handleNext}>
          <Text style={[styles.nextBtnText, { color: "#141218" }]}>NEXT: DEFINE STRUCTURE</Text>
          <ArrowRight size={20} color="#141218" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </View>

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
            <EnhancedFriendPicker theme={theme} selectedUserIds={assigneeIds} onToggle={toggleAssignee} />
            <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: theme.colors.accentPrimary, marginTop: 16 }]} onPress={() => setIsFriendModalOpen(false)}>
              <Text style={{ color: "#141218", fontWeight: "bold" }}>ГОТОВО ({assigneeIds.length})</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, marginBottom: 12, textAlign: "center" }]}>ВЫБОР ДАТЫ</Text>
            <View style={styles.ribbonContainer}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
                {availableDates.map((d, index) => {
                  const isSelected = tempDeadDate.toDateString() === d.toDateString();
                  const dayName = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
                  const dayNum = d.getDate().toString().padStart(2, "0");
                  return (
                    <TouchableOpacity key={index} onPress={() => setTempDeadDate(d)} style={[styles.dateCard, { backgroundColor: isSelected ? theme.colors.accentPrimary : theme.colors.surfaceCard, borderColor: isSelected ? theme.colors.accentPrimary : theme.colors.borderLight }]}>
                      <Text style={[styles.dayName, { color: isSelected ? "#141218" : theme.colors.textSecondary }]}>{dayName}</Text>
                      <Text style={[styles.dayNum, { color: isSelected ? "#141218" : theme.colors.textPure }]}>{dayNum}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, marginTop: 24, textAlign: "center" }]}>ВЫБОР ВРЕМЕНИ</Text>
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
                <TouchableOpacity style={[styles.nextBtn, { flex: 0.4, backgroundColor: theme.colors.surfaceCard, borderWidth: 1, borderColor: theme.colors.borderMain }]} onPress={removeDeadline}>
                  <Text style={{ color: theme.colors.p4, fontWeight: "bold", letterSpacing: 1 }}>СБРОС</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={[styles.nextBtn, { flex: 1, backgroundColor: theme.colors.accentPrimary }]} onPress={saveDeadline}>
                <Text style={{ color: "#141218", fontWeight: "bold", letterSpacing: 1 }}>СОХРАНИТЬ</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 60, paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { fontSize: 11, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace", textTransform: "uppercase" },
  iconBtn: { padding: 4 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },
  hugeInput: { fontSize: 28, fontWeight: "bold", lineHeight: 36, minHeight: 80, marginBottom: 40, fontFamily: Platform.OS === "ios" ? "System" : "Roboto" },
  sectionLabel: { fontSize: 10, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace", marginBottom: 16 },
  paramCard: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, justifyContent: "center", alignItems: "center", marginRight: 16 },
  paramInfo: { flex: 1 },
  paramTitle: { fontSize: 16, fontWeight: "600", marginBottom: 4 },
  paramSub: { fontSize: 10, fontWeight: "bold", letterSpacing: 1, fontFamily: "monospace", textTransform: "uppercase" },
  footer: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 16 },
  nextBtn: { flexDirection: "row", height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  nextBtnText: { fontSize: 13, fontWeight: "bold", letterSpacing: 1, fontFamily: "monospace" },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0, 0, 0, 0.7)" },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, elevation: 10 },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  sheetTitle: { fontSize: 12, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace" },
  ribbonContainer: { height: 90, marginBottom: 16, marginHorizontal: -20 },
  dateCard: { width: 70, height: 85, borderRadius: 16, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  dayName: { fontSize: 11, fontWeight: "bold", marginBottom: 6, letterSpacing: 1 },
  dayNum: { fontSize: 24, fontWeight: "bold" },
  timeSection: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginBottom: 16 },
  timeColumn: { alignItems: "center" },
  timeControlBtn: { padding: 12 },
  timeDigits: { fontSize: 48, fontWeight: "bold", fontFamily: "monospace" },
  timeColon: { fontSize: 40, fontWeight: "bold", fontFamily: "monospace", marginHorizontal: 12, paddingBottom: 8 },
  btnSecondary: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 12, borderWidth: 1 },
  confirmBtn: { height: 56, borderRadius: 12, justifyContent: "center", alignItems: "center" }
});
