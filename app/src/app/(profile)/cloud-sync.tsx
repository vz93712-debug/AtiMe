import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Switch } from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronLeft,
  Cloud,
  RefreshCw,
  Wifi,
  Database,
  CloudOff,
  CheckCircle2,
} from "lucide-react-native";

import { useThemeStore } from "../../store/themeStore";
import { useSyncStore } from "../../store/syncStore";
import { PrimaryButton } from "../../components/ui/AuthComponents";
import { syncData } from "../../database/sync";

export default function CloudSyncScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  const { autoSync, wifiOnly, lastSyncTime, setAutoSync, setWifiOnly, setLastSyncTime } = useSyncStore();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "success" | "error">("idle");

  const handleForceSync = async () => {
    setIsSyncing(true);
    setSyncStatus("idle");

    try {
      const success = await syncData();
      if (success) {
        setLastSyncTime(new Date());
        setSyncStatus("success");
      } else {
        setSyncStatus("error");
      }
    } catch (error) {
      setSyncStatus("error");
    } finally {
      setIsSyncing(false);
    }
  };

  const formattedTime = lastSyncTime
    ? `${new Date(lastSyncTime).getHours().toString().padStart(2, '0')}:${new Date(lastSyncTime).getMinutes().toString().padStart(2, '0')}`
    : "Never";

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft size={28} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          Cloud Sync
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.heroSection}>
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: theme.colors.surfaceCard,
                borderColor: syncStatus === "error" ? theme.colors.p4 : theme.colors.borderMain,
              },
            ]}
          >
            {isSyncing ? (
              <RefreshCw size={48} color={theme.colors.accentPrimary} />
            ) : syncStatus === "error" ? (
              <CloudOff size={48} color={theme.colors.p4} />
            ) : syncStatus === "success" ? (
              <CheckCircle2 size={48} color={theme.colors.p2} />
            ) : (
              <Cloud size={48} color={theme.colors.accentPrimary} />
            )}
          </View>
          <Text style={[styles.statusTitle, { color: theme.colors.textPure }]}>
            {isSyncing
              ? "Syncing data..."
              : syncStatus === "error"
              ? "Sync Failed"
              : "All data is synced"}
          </Text>
          <Text style={[styles.statusSubtitle, { color: theme.colors.textSecondary }]}>
            Last sync: {formattedTime}
          </Text>
        </View>

        <PrimaryButton
          title={isSyncing ? "SYNCING..." : "FORCE SYNC NOW"}
          icon={<RefreshCw size={18} color={theme.colors.textOnAccent} />}
          onPress={handleForceSync}
          isLoading={isSyncing}
        />

        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, marginTop: 40 }]}>
          SYNC PREFERENCES
        </Text>

        <View style={[styles.settingsGroup, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
          <View style={[styles.settingItem, { borderBottomColor: theme.colors.borderLight }]}>
            <Database size={22} color={theme.colors.textSecondary} />
            <View style={styles.settingText}>
              <Text style={[styles.settingTitle, { color: theme.colors.textPure }]}>Auto-Sync</Text>
              <Text style={[styles.settingSubtitle, { color: theme.colors.textSecondary }]}>Keep data updated in background</Text>
            </View>
            <Switch
              value={autoSync}
              onValueChange={setAutoSync}
              trackColor={{ false: theme.colors.borderLight, true: theme.colors.accentPrimary }}
            />
          </View>

          <View style={[styles.settingItem, { borderBottomWidth: 0 }]}>
            <Wifi size={22} color={theme.colors.textSecondary} />
            <View style={styles.settingText}>
              <Text style={[styles.settingTitle, { color: theme.colors.textPure }]}>Wi-Fi Only</Text>
              <Text style={[styles.settingSubtitle, { color: theme.colors.textSecondary }]}>Pause sync on cellular data</Text>
            </View>
            <Switch
              value={wifiOnly}
              onValueChange={setWifiOnly}
              trackColor={{ false: theme.colors.borderLight, true: theme.colors.accentPrimary }}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 60, paddingHorizontal: 16, paddingBottom: 20 },
  headerTitle: { fontSize: 18, fontWeight: "600", letterSpacing: 1 },
  iconButton: { padding: 8 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 16 },
  heroSection: { alignItems: "center", marginBottom: 32 },
  iconCircle: { width: 100, height: 100, borderRadius: 50, borderWidth: 1, justifyContent: "center", alignItems: "center", marginBottom: 24 },
  statusTitle: { fontSize: 20, fontWeight: "bold", marginBottom: 8 },
  statusSubtitle: { fontSize: 14 },
  sectionLabel: { fontSize: 11, fontWeight: "bold", letterSpacing: 1, marginBottom: 12, marginLeft: 4 },
  settingsGroup: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  settingItem: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1 },
  settingText: { flex: 1, marginLeft: 16, marginRight: 16 },
  settingTitle: { fontSize: 15, fontWeight: "600", marginBottom: 2 },
  settingSubtitle: { fontSize: 12 },
});
