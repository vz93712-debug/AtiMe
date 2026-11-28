import React, { useMemo, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, X, ChevronLeft, ChevronRight } from "lucide-react-native";

import { useThemeStore } from "../../store/themeStore";
import { useWizardStore } from "../../store/wizardStore";

export default function WizardStep2Screen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  const { title, date, setField, resetWizard } = useWizardStore();
  const centerDate = useMemo(() => date || new Date(), [date]);

  useEffect(() => {
    if (!date) setField("date", new Date());
  }, [date, setField]);

  const visibleDates = useMemo(() => {
    const dates = [];
    for (let i = -1; i <= 1; i++) {
      const d = new Date(centerDate);
      d.setDate(centerDate.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, [centerDate]);

  const currentMonthStr = centerDate.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();

  const handleClose = () => {
    resetWizard();
    router.navigate("/(tabs)");
  };

  const shiftMonth = (direction: number) => {
    const newDate = new Date(centerDate);
    newDate.setMonth(newDate.getMonth() + direction);
    setField("date", newDate);
  };

  const handleNext = () => {
    if (!date) setField("date", new Date());
    router.push("/wizard/step3");
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>STEP 2/3 // DATE ALLOCATION</Text>
        <TouchableOpacity onPress={handleClose} style={styles.iconBtn}>
          <X size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={[styles.titleDisplay, { borderColor: theme.colors.borderMain, backgroundColor: theme.colors.surfaceCard + "50" }]}>
          <Text style={[styles.titleText, { color: theme.colors.textPure }]} numberOfLines={1}>
            {title || "UNIDENTIFIED TASK"}
          </Text>
        </View>

        <View style={styles.dateSelectorArea}>
          <View style={styles.monthHeader}>
            <TouchableOpacity onPress={() => shiftMonth(-1)} style={styles.iconBtn}><ChevronLeft size={24} color={theme.colors.textPure} /></TouchableOpacity>
            <Text style={[styles.monthText, { color: theme.colors.textPure }]}>{currentMonthStr}</Text>
            <TouchableOpacity onPress={() => shiftMonth(1)} style={styles.iconBtn}><ChevronRight size={24} color={theme.colors.textPure} /></TouchableOpacity>
          </View>

          <View style={styles.ribbonContainer}>
            {visibleDates.map((d, index) => {
              const isCenter = index === 1;
              const dayName = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
              const dayNum = d.getDate().toString().padStart(2, "0");

              return (
                <TouchableOpacity
                  key={d.toISOString()}
                  style={[
                    styles.dateCard,
                    {
                      backgroundColor: isCenter ? theme.colors.accentPrimary : theme.colors.surfaceCard,
                      borderColor: isCenter ? theme.colors.accentPrimary : theme.colors.borderLight,
                      transform: [{ scale: isCenter ? 1.05 : 0.9 }],
                    },
                  ]}
                  onPress={() => setField("date", d)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dayName, { color: isCenter ? "#141218" : theme.colors.textSecondary }]}>{dayName}</Text>
                  <Text style={[styles.dayNum, { color: isCenter ? "#141218" : theme.colors.textPure }]}>{dayNum}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.mainBtn, { backgroundColor: theme.colors.accentPrimary }]} onPress={handleNext}>
          <Text style={[styles.mainBtnText, { color: "#141218" }]}>CONFIRM DATE</Text>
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
  content: { flex: 1, paddingTop: 10 },
  titleDisplay: { marginHorizontal: 20, paddingVertical: 16, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, marginBottom: 40, alignItems: "center" },
  titleText: { fontSize: 14, fontWeight: "500" },
  dateSelectorArea: { flex: 1, justifyContent: "center", paddingBottom: 40 },
  monthHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 40, marginBottom: 40 },
  monthText: { fontSize: 18, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace" },
  ribbonContainer: { flexDirection: "row", justifyContent: "center", alignItems: "center", paddingHorizontal: 10 },
  dateCard: { width: 100, height: 130, borderRadius: 20, borderWidth: 1, justifyContent: "center", alignItems: "center", marginHorizontal: 4 },
  dayName: { fontSize: 14, fontWeight: "bold", marginBottom: 8, letterSpacing: 1 },
  dayNum: { fontSize: 44, fontWeight: "bold" },
  footer: { paddingHorizontal: 20, paddingBottom: 40 },
  mainBtn: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  mainBtnText: { fontSize: 13, fontWeight: "bold", letterSpacing: 1 },
});
