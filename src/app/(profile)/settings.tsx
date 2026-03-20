import React, { useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, Flame, Calendar, Users, Coffee, Check, ChevronRight, Moon, Globe, Bell, Cloud, Trash2 } from "lucide-react-native";

// WATERMELON DB
import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import UserSettings from "../../database/models/UserSettings";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";

const SettingsContent = ({ settings, userId }: { settings: UserSettings | null; userId: string }) => {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  if (!settings) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background, justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={theme.colors.accentPrimary} />
      </View>
    );
  }

  // Явное обновление полей для WatermelonDB
  const updateSetting = async (field: string, value: any) => {
    await database.write(async () => {
      await settings.update((s: any) => {
        if (field === "defaultQuadrant") s.defaultQuadrant = value;
        if (field === "theme") s.theme = value;
        if (field === "enableDeadlineAlerts") s.enableDeadlineAlerts = value;
        if (field === "enableSocialPushes") s.enableSocialPushes = value;
        if (field === "startScreen") s.startScreen = value;
      });
    });
  };

  const PriorityOption = ({ id, quadrant, title, subtitle, icon: Icon, color }: any) => {
    const isSelected = settings.defaultQuadrant === quadrant;
    return (
      <TouchableOpacity
        style={[styles.priorityCard, { borderColor: isSelected ? color : theme.colors.borderLight }, isSelected && { backgroundColor: color + "15" }]}
        onPress={() => updateSetting("defaultQuadrant", quadrant)}
      >
        <Icon color={color} size={24} />
        <View style={styles.priorityTextContainer}>
          <Text style={[styles.priorityTitle, { color: theme.colors.textPure }]}>{title}</Text>
          <Text style={[styles.prioritySubtitle, { color: theme.colors.textSecondary }]}>{subtitle}</Text>
        </View>
        <View style={[styles.radioCircle, { borderColor: isSelected ? color : theme.colors.borderLight }]}>
          {isSelected && <Check size={16} color={color} />}
        </View>
      </TouchableOpacity>
    );
  };

  const SettingItem = ({ icon: Icon, title, subtitle, showArrow = true, rightElement, danger, onPress }: any) => (
    <TouchableOpacity style={[styles.settingItem, { borderBottomColor: theme.colors.borderLight }]} disabled={!onPress && !rightElement} onPress={onPress}>
      <Icon size={22} color={danger ? theme.colors.p4 : theme.colors.textSecondary} />
      <View style={styles.settingTextContainer}>
        <Text style={[styles.settingTitle, { color: danger ? theme.colors.p4 : theme.colors.textPure }]}>{title}</Text>
        {subtitle && <Text style={[styles.settingSubtitle, { color: theme.colors.textSecondary }]}>{subtitle}</Text>}
      </View>
      {rightElement ? rightElement : showArrow && <ChevronRight size={20} color={theme.colors.textSecondary} />}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft size={28} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>Settings</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* TASK PREFERENCES */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>TASK PREFERENCES</Text>
          <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>DEFAULT WEIGHT FOR QUICK ADD{"\n"}Determines default priority when creating via bottom sheet</Text>

          <View style={[styles.priorityList, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <PriorityOption id="P4" quadrant={4} title="P4: Do First" subtitle="URGENT & IMPORTANT" icon={Flame} color={theme.colors.p4} />
            <PriorityOption id="P3" quadrant={3} title="P3: Schedule" subtitle="IMPORTANT, NOT URGENT" icon={Calendar} color={theme.colors.p3} />
            <PriorityOption id="P2" quadrant={2} title="P2: Delegate" subtitle="URGENT, NOT IMPORTANT" icon={Users} color={theme.colors.p2} />
            <PriorityOption id="P1" quadrant={1} title="P1: Unsorted (Default)" subtitle="NO INTRINSIC WEIGHT" icon={Coffee} color={theme.colors.p1} />
          </View>
        </View>

        {/* APP PREFERENCES */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>APP PREFERENCES</Text>
          <View style={[styles.cardGroup, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <SettingItem icon={Moon} title="Theme" subtitle={settings.theme === "dark" ? "Dark Mode" : settings.theme === "light" ? "Light Mode" : "System Default"} onPress={() => router.push("/(profile)/theme")} />
            <SettingItem icon={Globe} title="Language & Region" subtitle="English (US), UTC+3" onPress={() => router.push("/(profile)/language")} />
          </View>
        </View>

        {/* NOTIFICATIONS */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>NOTIFICATIONS</Text>
          <View style={[styles.cardGroup, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <SettingItem icon={Bell} title="Task Reminders" subtitle="Push notifications for deadlines" showArrow={false} rightElement={
              <Switch value={settings.enableDeadlineAlerts} onValueChange={(val) => updateSetting("enableDeadlineAlerts", val)} trackColor={{ false: theme.colors.borderLight, true: theme.colors.accentPrimary }} thumbColor="#ffffff" />
            } />
            <SettingItem icon={Users} title="Social Activity" subtitle="Friend requests and shared goals updates" showArrow={false} rightElement={
              <Switch value={settings.enableSocialPushes} onValueChange={(val) => updateSetting("enableSocialPushes", val)} trackColor={{ false: theme.colors.borderLight, true: theme.colors.accentPrimary }} thumbColor="#ffffff" />
            } />
          </View>
        </View>

        {/* DATA & SECURITY */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>DATA & SECURITY</Text>
          <View style={[styles.cardGroup, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <SettingItem icon={Cloud} title="Cloud Sync" subtitle="Manage online backups" onPress={() => router.push("/(profile)/cloud-sync")} />
            <SettingItem icon={Trash2} title="Delete Account" danger={true} onPress={() => router.push("/(profile)/delete-account")} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

// 1. Обертка для реактивности самой записи
const ReactiveSettingsContent = withObservables(['settings'], ({ settings }: { settings: UserSettings }) => ({
  settings: settings.observe()
}))(SettingsContent);

// 2. Обертка для поиска/создания настроек
const SettingsController = ({ settingsList, userId }: { settingsList: UserSettings[], userId: string }) => {
  useEffect(() => {
    if (settingsList.length === 0) {
      const createDefaultSettings = async () => {
        try {
          await database.write(async () => {
            await database.get<UserSettings>("user_settings").create((s) => {
              (s as any)._raw.user_id = userId;
              s.defaultQuadrant = 2;
              s.enableSocialPushes = true;
              s.enableDeadlineAlerts = true;
              s.enableDailyBriefing = false;
              s.theme = "system";
              s.startScreen = "home";
            });
          });
        } catch (error) { console.error(error); }
      };
      createDefaultSettings();
    }
  }, [settingsList.length, userId]);

  if (settingsList.length === 0) return null;
  return <ReactiveSettingsContent settings={settingsList[0]} userId={userId} />;
};

const EnhancedSettingsController = withObservables(["userId"], ({ userId }: { userId: string }) => ({
  settingsList: database.get<UserSettings>("user_settings").query(Q.where("user_id", userId)).observe(),
}))(SettingsController);

export default function SettingsScreen() {
  const { user } = useAuthStore();
  const userId = (user as any)?.id || "u1";
  return <EnhancedSettingsController userId={userId} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 }, header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 60, paddingHorizontal: 16, paddingBottom: 20 }, headerTitle: { fontSize: 18, fontWeight: "600", letterSpacing: 1 }, iconButton: { padding: 8 }, scrollContent: { paddingHorizontal: 24, paddingBottom: 60 }, section: { marginBottom: 32 }, sectionTitle: { fontSize: 11, fontWeight: "bold", letterSpacing: 1.5, marginBottom: 8, marginLeft: 4 }, sectionDescription: { fontSize: 12, lineHeight: 18, marginBottom: 16, marginLeft: 4, textTransform: "uppercase" }, priorityList: { borderRadius: 16, borderWidth: 1, overflow: "hidden" }, priorityCard: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1 }, priorityTextContainer: { flex: 1, marginLeft: 16 }, priorityTitle: { fontSize: 15, fontWeight: "bold", marginBottom: 2 }, prioritySubtitle: { fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 }, radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, justifyContent: "center", alignItems: "center" }, cardGroup: { borderRadius: 16, borderWidth: 1, overflow: "hidden" }, settingItem: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1 }, settingTextContainer: { flex: 1, marginLeft: 16, marginRight: 16 }, settingTitle: { fontSize: 15, fontWeight: "600", marginBottom: 2 }, settingSubtitle: { fontSize: 12 },
});
