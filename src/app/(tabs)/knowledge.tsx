import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Search,
  FileText,
  Play,
  File,
  Folder,
  X as CloseIcon,
  Inbox,
  Trash2,
} from "lucide-react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { withObservables } from "@nozbe/watermelondb/react";
import { database } from "../../database";
import Material from "../../database/models/Material";
import Task from "../../database/models/Task";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

type MaterialType = "article" | "video" | "note";

const FILTERS: { label: string; value: MaterialType | "all" }[] = [
  { label: "ARTICLES", value: "article" },
  { label: "VIDEOS", value: "video" },
  { label: "NOTES", value: "note" },
];

const MaterialsList = ({
  materials,
  activeFilter,
  searchQuery,
  theme,
  onSelect,
}: {
  materials: Material[];
  activeFilter: string;
  searchQuery: string;
  theme: any;
  onSelect: (m: Material) => void;
}) => {
  const getIconForType = (type: string) => {
    if (type === "article")
      return <FileText size={20} color={theme.colors.textPure} />;
    if (type === "video") return <Play size={20} color={theme.colors.p4} />;
    return <File size={20} color={theme.colors.p2} />;
  };

  const formatDate = (date: Date) => {
    return date
      .toLocaleDateString("en-US", { day: "2-digit", month: "short" })
      .toUpperCase();
  };

  const filteredMaterials = materials
    .filter((m) => activeFilter === "all" || m.type === activeFilter)
    .filter((m) => m.title.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  if (filteredMaterials.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Folder
          size={48}
          color={theme.colors.textSecondary}
          style={{ opacity: 0.3, marginBottom: 24 }}
        />
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          ARCHIVE IS EMPTY //{"\n"}БАЗА ЗНАНИЙ ПУСТА
        </Text>
      </View>
    );
  }

  return (
    <>
      {filteredMaterials.map((item) => (
        <AnimatedTouchableOpacity
          key={item.id}
          layout={LinearTransition.springify().damping(18).stiffness(150)}
          style={[
            styles.materialCard,
            {
              backgroundColor: theme.colors.surfaceCard,
              borderColor: theme.colors.borderMain,
            },
          ]}
          activeOpacity={0.8}
          onPress={() => onSelect(item)}
        >
          <View
            style={[
              styles.cardIconBox,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.borderLight,
              },
            ]}
          >
            {getIconForType(item.type)}
          </View>

          <View style={styles.cardContent}>
            <Text
              style={[styles.cardTitle, { color: theme.colors.textPure }]}
              numberOfLines={2}
            >
              {item.title}
            </Text>
            <View style={styles.metaRow}>
              <Text
                style={[
                  styles.metaTextSource,
                  {
                    color:
                      item.type === "video"
                        ? theme.colors.p4
                        : item.type === "note"
                        ? theme.colors.p2
                        : theme.colors.textSecondary,
                  },
                ]}
              >
                {item.source || "UNKNOWN"}
              </Text>
              <Text
                style={[styles.metaDot, { color: theme.colors.textSecondary }]}
              >
                {" "}
                •{" "}
              </Text>
              <Text
                style={[
                  styles.metaTextDate,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {formatDate(item.createdAt)}
              </Text>
            </View>
          </View>
        </AnimatedTouchableOpacity>
      ))}
    </>
  );
};

const EnhancedMaterialsList = withObservables([], () => ({
  materials: database.get<Material>("materials").query().observe(),
}))(MaterialsList as any);

export default function KnowledgeScreen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || "u1";
  const currentUserIcon =
    (user as any)?.icon_text ||
    (user as any)?.username?.substring(0, 2).toUpperCase() ||
    "??";

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<MaterialType | "all">("all");
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const formatDateModal = (date?: Date) => {
    if (!date) return "";
    return date
      .toLocaleDateString("en-US", { day: "2-digit", month: "short" })
      .toUpperCase();
  };

  const handleReturnToInbox = async () => {
    if (!selectedMaterial) return;

    await database.write(async () => {
      await database.get<Task>("tasks").create((t) => {
        t.text = `Изучить: ${selectedMaterial.title}`;
        t.description = selectedMaterial.text || "";
        t.status = "in_progress";
        t.ownerId = currentUserId;
        t.quadrant = 4;
        t.isMaterial = false;
        t.isDeadline = false;
      });
    });

    setSelectedMaterial(null);
    showToast("ДОБАВЛЕНО В ИНБОКС");
  };

  const handleDelete = async () => {
    if (!selectedMaterial) return;

    await database.write(async () => {
      await selectedMaterial.markAsDeleted();
    });

    setSelectedMaterial(null);
    showToast("МАТЕРИАЛ УДАЛЕН");
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <View style={{ width: 36 }} />
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          DATA VAULT // KNOWLEDGE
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
            style={[styles.avatarText, { color: theme.colors.textSecondary }]}
          >
            {currentUserIcon}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: theme.colors.surfaceCard,
              borderColor: theme.colors.borderMain,
            },
          ]}
        >
          <Search
            size={20}
            color={theme.colors.textSecondary}
            style={{ marginRight: 12 }}
          />
          <TextInput
            style={[styles.searchInput, { color: theme.colors.textPure }]}
            placeholder="Search saved materials..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "center",
          marginBottom: 32,
          gap: 12,
        }}
      >
        {FILTERS.map((f) => {
          const isActive = activeFilter === f.value;
          return (
            <TouchableOpacity
              key={f.value}
              style={[
                styles.filterBtn,
                {
                  backgroundColor: isActive
                    ? theme.colors.borderMain
                    : theme.colors.surfaceCard,
                },
              ]}
              onPress={() => setActiveFilter(isActive ? "all" : f.value)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color: isActive
                      ? theme.colors.textPure
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPure }]}>
            RECENTLY SAVED
          </Text>
        </View>

        <EnhancedMaterialsList
          activeFilter={activeFilter}
          searchQuery={searchQuery}
          theme={theme}
          onSelect={setSelectedMaterial}
        />
      </ScrollView>

      <Modal
        visible={!!selectedMaterial}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSelectedMaterial(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setSelectedMaterial(null)}
          />

          <View
            style={[
              styles.modalSheetFull,
              { backgroundColor: theme.colors.surfaceCard },
            ]}
          >
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1, paddingRight: 16 }}>
                <Text
                  style={[styles.sheetTitle, { color: theme.colors.textPure }]}
                  numberOfLines={2}
                >
                  {selectedMaterial?.title}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedMaterial(null)}>
                <CloseIcon size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 40 }}
            >
              <View style={styles.metaRowDetail}>
                <Text
                  style={[
                    styles.metaTextSource,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {selectedMaterial?.source || "UNKNOWN"}
                </Text>
                <Text
                  style={[
                    styles.metaDot,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {" "}
                  •{" "}
                </Text>
                <Text
                  style={[
                    styles.metaTextDate,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {formatDateModal(selectedMaterial?.createdAt)}
                </Text>
              </View>

              <Text
                style={[styles.contentText, { color: theme.colors.textPure }]}
              >
                {selectedMaterial?.text}
              </Text>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.actionBtnPrimary,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.borderMain,
                  },
                ]}
                activeOpacity={0.7}
                onPress={handleReturnToInbox}
              >
                <Inbox
                  size={18}
                  color={theme.colors.textPure}
                  style={{ marginRight: 12 }}
                />
                <Text
                  style={[
                    styles.actionBtnText,
                    { color: theme.colors.textPure },
                  ]}
                >
                  ВЕРНУТЬ В ИНБОКС
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionBtnDanger,
                  {
                    backgroundColor: theme.colors.p4 + "15",
                    borderColor: theme.colors.p4 + "50",
                  },
                ]}
                activeOpacity={0.7}
                onPress={handleDelete}
              >
                <Trash2
                  size={18}
                  color={theme.colors.p4}
                  style={{ marginRight: 12 }}
                />
                <Text
                  style={[styles.actionBtnText, { color: theme.colors.p4 }]}
                >
                  УДАЛИТЬ ИЗ АРХИВА
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {toastMsg && (
        <View
          style={[
            styles.toast,
            { backgroundColor: theme.colors.accentPrimary },
          ]}
        >
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}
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
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: Platform.OS === "ios" ? "System" : "Roboto",
  },
  filterBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  filterText: {
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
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
  materialCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  cardIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 22,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaRowDetail: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#ffffff10",
  },
  metaTextSource: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
    textTransform: "uppercase",
  },
  metaTextDate: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
  },
  metaDot: {
    fontSize: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
  modalSheetFull: {
    flex: 0.95,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 0,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "bold",
    lineHeight: 26,
  },
  contentText: {
    fontSize: 16,
    lineHeight: 26,
  },
  modalFooter: {
    paddingTop: 16,
    paddingBottom: 40,
    gap: 12,
  },
  actionBtnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 1,
  },
  actionBtnDanger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
  },
  toast: {
    position: "absolute",
    top: 120,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  toastText: {
    color: "#141218",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
    fontFamily: "monospace",
  },
});
