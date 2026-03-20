import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, X, LayoutGrid, Clock, CheckSquare, Square } from "lucide-react-native";

import { useThemeStore } from "../../store/themeStore";
import { useWizardStore } from "../../store/wizardStore";

export default function WizardStep1Screen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  const { title, type, scheduleType, deadline, setField, resetWizard } = useWizardStore();

  const handleClose = () => {
    resetWizard();
    router.navigate("/(tabs)");
  };

  const handleNext = () => {
    if (scheduleType) {
      if (type === "routine" || deadline) {
        router.push("/wizard/step3");
      } else {
        router.push("/wizard/step2");
      }
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          ШАГ 1/3: ТИП ВРЕМЕНИ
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

        <View style={[styles.card, { borderColor: theme.colors.borderMain }]}>
          <Text style={[styles.cardLabel, { color: theme.colors.textPure }]}>
            ВЫБОР МЕТОДА РАСПРЕДЕЛЕНИЯ
          </Text>

          <TouchableOpacity
            style={[styles.optionBtn, { borderColor: scheduleType === "zone" ? theme.colors.accentPrimary : theme.colors.borderLight }]}
            onPress={() => setField("scheduleType", "zone")}
            activeOpacity={0.7}
          >
            <LayoutGrid size={24} color={scheduleType === "zone" ? theme.colors.accentPrimary : theme.colors.textSecondary} />
            <View style={styles.optionInfo}>
              <Text style={[styles.optionTitle, { color: theme.colors.textPure }]}>Временная зона</Text>
              <Text style={[styles.optionSub, { color: theme.colors.textSecondary }]}>УТРО / ДЕНЬ / ВЕЧЕР</Text>
            </View>
            {scheduleType === "zone" ? <CheckSquare size={24} color={theme.colors.accentPrimary} /> : <Square size={24} color={theme.colors.textSecondary} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionBtn, { borderColor: scheduleType === "exact" ? theme.colors.accentPrimary : theme.colors.borderLight, marginBottom: 0 }]}
            onPress={() => setField("scheduleType", "exact")}
            activeOpacity={0.7}
          >
            <Clock size={24} color={scheduleType === "exact" ? theme.colors.accentPrimary : theme.colors.textSecondary} />
            <View style={styles.optionInfo}>
              <Text style={[styles.optionTitle, { color: theme.colors.textPure }]}>Точное время</Text>
              <Text style={[styles.optionSub, { color: theme.colors.textSecondary }]}>ВЫБОР ТОЧНОГО ВРЕМЕНИ</Text>
            </View>
            {scheduleType === "exact" ? <CheckSquare size={24} color={theme.colors.accentPrimary} /> : <Square size={24} color={theme.colors.textSecondary} />}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.mainBtn, { backgroundColor: theme.colors.accentPrimary, opacity: scheduleType ? 1 : 0.5 }]}
          disabled={!scheduleType}
          onPress={handleNext}
        >
          <Text style={[styles.mainBtnText, { color: "#141218" }]}>ПРОДОЛЖИТЬ</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 60, paddingHorizontal: 20, paddingBottom: 20 },
  headerTitle: { fontSize: 12, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace" },
  iconBtn: { padding: 4 },
  content: { flex: 1, paddingHorizontal: 20 },
  titleDisplay: { paddingVertical: 16, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, marginBottom: 24, alignItems: "center" },
  titleText: { fontSize: 14, fontWeight: "500" },
  card: { borderWidth: 1, borderRadius: 16, padding: 20 },
  cardLabel: { fontSize: 10, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace", marginBottom: 20 },
  optionBtn: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  optionInfo: { flex: 1, marginLeft: 16 },
  optionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 4 },
  optionSub: { fontSize: 9, fontWeight: "bold", letterSpacing: 1 },
  footer: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 16 },
  mainBtn: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  mainBtnText: { fontSize: 13, fontWeight: "bold", letterSpacing: 1 },
});
