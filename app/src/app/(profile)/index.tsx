import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { X, LogOut, Settings, User, Crown, Users, ChevronRight, Cloud } from "lucide-react-native";

// WATERMELON DB
import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import Task from "../../database/models/Task";
import Goal from "../../database/models/Goal";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";

interface MenuItemProps { icon: any; title: string; subtitle?: string; onPress: () => void; isAccent?: boolean; theme: any; }

const MenuItem = ({ icon: Icon, title, subtitle, onPress, isAccent = false, theme }: MenuItemProps) => (
  <TouchableOpacity style={[styles.menuItem, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]} activeOpacity={0.7} onPress={onPress}>
    <View style={[styles.menuIconBox, isAccent ? { backgroundColor: theme.colors.accentPrimary + "20", borderColor: theme.colors.accentPrimary, borderWidth: 1 } : { backgroundColor: theme.colors.background, borderColor: theme.colors.borderLight, borderWidth: 1 }]}>
      <Icon size={18} color={isAccent ? theme.colors.accentPrimary : theme.colors.textSecondary} />
    </View>
    <View style={styles.menuTextContainer}>
      <Text style={[styles.menuTitle, { color: isAccent ? theme.colors.accentPrimary : theme.colors.textPure }]}>{title}</Text>
      {subtitle && <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>{subtitle}</Text>}
    </View>
    <ChevronRight size={20} color={theme.colors.textSecondary} />
  </TouchableOpacity>
);

const ProfileContent = ({ completedTasksCount, activeGoalsCount }: any) => {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const { user, isGuest, logout } = useAuthStore();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleClose = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout(); // Ждем завершения сетевого запроса и очистки БД
      router.replace("/(auth)/login");
    } catch (e) {
      console.error(e);
      // Даже если ошибка сети, мы все равно выкидываем на логин (стор уже очищен)
      router.replace("/(auth)/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <View style={{ width: 40 }} />
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>SYSTEM // PROFILE</Text>
        <TouchableOpacity onPress={handleClose} style={styles.iconButton}>
          <X size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.userInfo}>
          <View style={[styles.avatar, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <Text style={{ fontSize: 28, fontWeight: 'bold', color: theme.colors.textSecondary }}>
              {isGuest ? "G" : user?.icon_text || user?.username?.substring(0, 2).toUpperCase() || "??"}
            </Text>
          </View>
          <Text style={[styles.userName, { color: theme.colors.textPure }]}>{isGuest ? "GUEST IDENTITY" : user?.username || "UNKNOWN USER"}</Text>
          {!isGuest && <Text style={[styles.userEmail, { color: theme.colors.textSecondary }]}>{user?.email}</Text>}
        </View>

        <View style={styles.statsContainer}>
          <View style={[styles.statBox, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <Text style={[styles.statValue, { color: theme.colors.textPure }]}>{completedTasksCount}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>TASKS DONE</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
            <Text style={[styles.statValue, { color: theme.colors.p2 }]}>{activeGoalsCount}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>ACTIVE GOALS</Text>
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>ACCOUNT SETTINGS</Text>

          <MenuItem icon={Cloud} title="Cloud Sync" subtitle="Manage data" onPress={() => router.push("/(profile)/cloud-sync" as any)} theme={theme} />
          <MenuItem icon={Crown} title="Subscription" subtitle="Free Plan" isAccent={true} onPress={() => router.push("/(profile)/subscription" as any)} theme={theme} />
          <MenuItem icon={Users} title="Friends & Invites" subtitle="Manage network" onPress={() => router.push("/(profile)/friends" as any)} theme={theme} />
          <MenuItem icon={Settings} title="System Preferences" subtitle="Theme, Notifications" onPress={() => router.push("/(profile)/settings" as any)} theme={theme} />
        </View>

        <View style={styles.dangerZone}>
          <TouchableOpacity style={[styles.logoutButton, { borderColor: theme.colors.borderMain, backgroundColor: theme.colors.surfaceCard }]} activeOpacity={0.7} onPress={handleLogout} disabled={isLoggingOut}>
            {isLoggingOut ? <ActivityIndicator size="small" color={theme.colors.p4} /> : <LogOut size={18} color={theme.colors.p4} />}
            <Text style={[styles.logoutText, { color: theme.colors.p4 }]}>{isLoggingOut ? "DISCONNECTING..." : "DISCONNECT ACCOUNT"}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const EnhancedProfileContent = withObservables([], () => ({
  completedTasksCount: database.get<Task>("tasks").query(Q.where("status", "completed")).observeCount(),
  activeGoalsCount: database.get<Goal>("goals").query(Q.where("is_completed", false)).observeCount(),
}))(ProfileContent as any);

export default function ProfileScreen() { return <EnhancedProfileContent />; }

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 60, paddingHorizontal: 20, paddingBottom: 32 },
  headerTitle: { fontSize: 12, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace" },
  iconButton: { padding: 8, marginHorizontal: -8 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },
  userInfo: { alignItems: "center", marginBottom: 32 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 1, justifyContent: "center", alignItems: "center", marginBottom: 16 },
  userName: { fontSize: 16, fontWeight: "bold", letterSpacing: 1, fontFamily: "monospace", marginBottom: 4 },
  userEmail: { fontSize: 12, fontFamily: "monospace" },
  statsContainer: { flexDirection: "row", gap: 12, marginBottom: 32 },
  statBox: { flex: 1, paddingVertical: 16, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 24, fontWeight: "bold", marginBottom: 4 },
  statLabel: { fontSize: 9, fontWeight: "bold", letterSpacing: 1, fontFamily: "monospace" },
  menuSection: { marginBottom: 40, gap: 12 },
  sectionLabel: { fontSize: 10, fontWeight: "bold", letterSpacing: 2, fontFamily: "monospace", marginBottom: 8, marginLeft: 4 },
  menuItem: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1 },
  menuIconBox: { width: 36, height: 36, borderRadius: 10, justifyContent: "center", alignItems: "center", marginRight: 16 },
  menuTextContainer: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: "600", marginBottom: 2 },
  menuSubtitle: { fontSize: 11, fontWeight: "bold", fontFamily: "monospace", marginTop: 2 },
  dangerZone: { marginTop: "auto" },
  logoutButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", padding: 18, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", gap: 12 },
  logoutText: { fontSize: 12, fontWeight: "bold", letterSpacing: 1, fontFamily: "monospace" },
});
