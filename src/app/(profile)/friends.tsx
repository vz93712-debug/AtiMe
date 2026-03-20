import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, UserPlus, Check, X, Search, UserCheck, Clock } from "lucide-react-native";

// WATERMELON DB & RXJS
import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import Friend from "../../database/models/Friend";
import User from "../../database/models/User";
import { map } from "rxjs/operators";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";

type TabType = "friends" | "requests";
const API_URL = "http://89.150.35.170/api";

// ==========================================
// 1. КОМПОНЕНТ ДРУГА / ЗАЯВКИ
// ==========================================
const FriendItem = ({ friendRecord, userObj, theme, isRequest }: any) => {
  const handleAccept = async () => {
    await database.write(async () => {
      await friendRecord.update((f: Friend) => {
        f.status = "accepted";
      });
    });
  };

  const handleRemoveOrDecline = async () => {
    await database.write(async () => {
      await friendRecord.markAsDeleted();
    });
  };

  // 🛡️ ЗАЩИТА ОТ ПРИЗРАКОВ: Если юзер еще не успел записаться в локальную БД при синке
  if (!userObj) {
    return (
      <View style={[styles.userCard, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain, opacity: 0.6 }]}>
        <View style={[styles.avatar, { backgroundColor: theme.colors.background, borderColor: theme.colors.borderLight }]}>
          <Clock size={20} color={theme.colors.textSecondary} />
        </View>
        <View style={styles.userInfo}>
          <Text style={[styles.name, { color: theme.colors.textSecondary }]}>Loading user...</Text>
          <Text style={[styles.username, { color: theme.colors.textSecondary }]}>Waiting for sync...</Text>
        </View>
        <TouchableOpacity style={[styles.iconBtnOutline, { borderColor: theme.colors.borderLight }]} onPress={handleRemoveOrDecline}>
          <X size={20} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>
    );
  }

  const initials = userObj.iconText || userObj.username?.substring(0, 2).toUpperCase() || "??";

  return (
    <View style={[styles.userCard, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
      <View style={[styles.avatar, { backgroundColor: theme.colors.background, borderColor: theme.colors.borderLight }]}>
        <Text style={{ fontSize: 16, fontWeight: "bold", color: theme.colors.textSecondary }}>{initials}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={[styles.name, { color: theme.colors.textPure }]}>{userObj.username}</Text>
        <Text style={[styles.username, { color: theme.colors.textSecondary }]}>{userObj.email}</Text>
        {!isRequest && (
          <Text style={[styles.sharedGoals, { color: theme.colors.accentPrimary }]}>Connected</Text>
        )}
      </View>

      {isRequest ? (
        <View style={styles.requestActions}>
          <TouchableOpacity style={[styles.iconBtnOutline, { borderColor: theme.colors.borderLight }]} onPress={handleRemoveOrDecline}>
            <X size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.iconBtnPrimary, { backgroundColor: theme.colors.accentPrimary }]} onPress={handleAccept}>
            <Check size={20} color={theme.colors.textOnAccent || "#141218"} />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={[styles.actionBtnOutline, { borderColor: theme.colors.borderLight }]} onPress={handleRemoveOrDecline}>
          <Text style={[styles.actionBtnTextOutline, { color: theme.colors.textSecondary }]}>Remove</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// 🛡️ МЯГКОЕ НАБЛЮДЕНИЕ: Ищем юзера через query, чтобы не падать, если его пока нет
const EnhancedFriendItem = withObservables(["friendRecord", "currentUserId"], ({ friendRecord, currentUserId }: any) => {
  const targetUserId = friendRecord.userFromId === currentUserId ? friendRecord.userToId : friendRecord.userFromId;

  const targetUserObservable = database.get<User>("users")
    .query(Q.where("id", targetUserId))
    .observe()
    .pipe(map(users => users[0] || null));

  return { friendRecord, userObj: targetUserObservable };
})(FriendItem as any);

// ==========================================
// 2. КОМПОНЕНТ РЕЗУЛЬТАТА ПОИСКА
// ==========================================
const SearchResultItem = ({ userObj, allRelations, currentUserId, theme }: any) => {
  const initials = userObj.iconText || userObj.username.substring(0, 2).toUpperCase();

  const relation = allRelations.find(
    (f: Friend) => (f.userFromId === currentUserId && f.userToId === userObj.id) || (f.userFromId === userObj.id && f.userToId === currentUserId)
  );

  const handleSendRequest = async () => {
    try {
      await database.write(async () => {
        await database.get<Friend>("friends").create((f) => {
          f.userFromId = currentUserId;
          f.userToId = userObj.id;
          f.status = "pending";
        });
      });
      Alert.alert("Success", `Request sent to ${userObj.username}`);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not send request");
    }
  };

  return (
    <View style={[styles.userCard, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
      <View style={[styles.avatar, { backgroundColor: theme.colors.background, borderColor: theme.colors.borderLight }]}>
        <Text style={{ fontSize: 16, fontWeight: "bold", color: theme.colors.textSecondary }}>{initials}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={[styles.name, { color: theme.colors.textPure }]}>{userObj.username}</Text>
        <Text style={[styles.username, { color: theme.colors.textSecondary }]}>{userObj.email}</Text>
      </View>

      {!relation ? (
        <TouchableOpacity style={[styles.actionBtnOutline, { borderColor: theme.colors.accentPrimary }]} onPress={handleSendRequest}>
          <UserPlus size={16} color={theme.colors.accentPrimary} style={{ marginRight: 6 }} />
          <Text style={[styles.actionBtnTextOutline, { color: theme.colors.accentPrimary }]}>Add</Text>
        </TouchableOpacity>
      ) : relation.status === "accepted" ? (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <UserCheck size={16} color={theme.colors.p2} style={{ marginRight: 6 }} />
          <Text style={{ color: theme.colors.p2, fontSize: 12, fontWeight: "bold" }}>Friend</Text>
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Clock size={16} color={theme.colors.textSecondary} style={{ marginRight: 6 }} />
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: "bold" }}>Pending</Text>
        </View>
      )}
    </View>
  );
};

// ==========================================
// 3. ОСНОВНОЙ ЭКРАН
// ==========================================
const FriendsListContent = ({ acceptedFriends, pendingRequests, allRelations, currentUserId }: any) => {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("friends");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      const trimmedQuery = searchQuery.trim();
      if (trimmedQuery.length < 2) {
        setSearchResults([]);
        return;
      }

      setIsLoading(true);
      const lowerQuery = trimmedQuery.toLowerCase();

      // 1. Локальный поиск
      const localUsers = await database.get<User>("users").query().fetch();
      const filteredLocally = localUsers.filter((u) =>
        u.id !== currentUserId &&
        (u.username.toLowerCase().includes(lowerQuery) || u.email.toLowerCase().includes(lowerQuery))
      );
      setSearchResults(filteredLocally);

      // 2. Поиск через бэкенд
      try {
        const { token } = useAuthStore.getState();
        const isEmail = trimmedQuery.includes('@');
        const paramName = isEmail ? 'email' : 'username';

        const response = await fetch(`${API_URL}/auth/users/search/?${paramName}=${encodeURIComponent(trimmedQuery)}`, {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });

        if (response.ok) {
          const data = await response.json();
          if (data.found && data.user && data.user.uuid) {
            const apiUser = data.user;
            if (apiUser.uuid !== currentUserId) {
              const existingUser = await database.get<User>("users").find(apiUser.uuid).catch(() => null);

              if (!existingUser) {
                await database.write(async () => {
                  await database.get<User>("users").create((u) => {
                    u._raw.id = apiUser.uuid;
                    u.username = apiUser.username || "Unknown";
                    u.email = apiUser.email || "";
                    u.iconText = apiUser.icon_text || null;
                    u.iconColor = apiUser.icon_color || 1;
                    u.refCode = apiUser.ref_code || "";
                  });
                });
              }

              const updatedLocalUsers = await database.get<User>("users").query().fetch();
              const freshFiltered = updatedLocalUsers.filter((u) =>
                u.id !== currentUserId &&
                (u.username.toLowerCase().includes(lowerQuery) || u.email.toLowerCase().includes(lowerQuery))
              );
              setSearchResults(freshFiltered);
            }
          }
        }
      } catch (error) {
        console.warn("Search API error:", error);
      } finally {
        setIsLoading(false);
      }
    };

    const timeoutId = setTimeout(fetchUsers, 500);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, currentUserId]);

  const listData = activeTab === "friends" ? acceptedFriends : pendingRequests;
  const isSearching = searchQuery.trim().length >= 2;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft size={28} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>Network</Text>
        <View style={{ width: 44 }}>
          {isLoading && <ActivityIndicator size="small" color={theme.colors.accentPrimary} />}
        </View>
      </View>

      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <View style={[styles.searchBox, { backgroundColor: theme.colors.surfaceCard, borderColor: theme.colors.borderMain }]}>
          <Search size={20} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            style={[styles.searchInput, { color: theme.colors.textPure }]}
            placeholder="Search by username or email..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
             <TouchableOpacity onPress={() => setSearchQuery("")}>
               <X size={20} color={theme.colors.textSecondary} />
             </TouchableOpacity>
          )}
        </View>
      </View>

      {!isSearching && (
        <View style={styles.tabContainer}>
          <TouchableOpacity style={[styles.tab, activeTab === "friends" ? { backgroundColor: theme.colors.accentPrimary } : { backgroundColor: theme.colors.surfaceCard }]} onPress={() => setActiveTab("friends")}>
            <Text style={[styles.tabText, activeTab === "friends" ? { color: "#141218", fontWeight: "bold" } : { color: theme.colors.textSecondary }]}>My Friends ({acceptedFriends.length})</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.tab, activeTab === "requests" ? { backgroundColor: theme.colors.accentPrimary } : { backgroundColor: theme.colors.surfaceCard }]} onPress={() => setActiveTab("requests")}>
            <Text style={[styles.tabText, activeTab === "requests" ? { color: "#141218", fontWeight: "bold" } : { color: theme.colors.textSecondary }]}>Requests ({pendingRequests.length})</Text>
          </TouchableOpacity>
        </View>
      )}

      {isSearching ? (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <SearchResultItem userObj={item} allRelations={allRelations} currentUserId={currentUserId} theme={theme} />}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            !isLoading ? (
              <Text style={{ color: theme.colors.textSecondary, textAlign: "center", marginTop: 40, fontFamily: "monospace" }}>USER NOT FOUND</Text>
            ) : null
          }
        />
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <EnhancedFriendItem friendRecord={item} currentUserId={currentUserId} theme={theme} isRequest={activeTab === "requests"} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={{ color: theme.colors.textSecondary, textAlign: "center", marginTop: 40, fontFamily: "monospace" }}>NOTHING HERE YET</Text>}
        />
      )}
    </View>
  );
};

// ==========================================
// HOC: ПОДПИСКИ
// ==========================================
const EnhancedFriendsList = withObservables(["currentUserId"], ({ currentUserId }: { currentUserId: string }) => ({
  acceptedFriends: database.get<Friend>("friends").query(
    Q.where("status", "accepted"),
    Q.or(Q.where("user_from_id", currentUserId), Q.where("user_to_id", currentUserId))
  ).observe(),
  pendingRequests: database.get<Friend>("friends").query(
    Q.where("status", "pending"), Q.where("user_to_id", currentUserId)
  ).observe(),
  allRelations: database.get<Friend>("friends").query(
    Q.or(Q.where("user_from_id", currentUserId), Q.where("user_to_id", currentUserId))
  ).observe(),
}))(FriendsListContent as any);

export default function FriendsScreen() {
  const { user } = useAuthStore();
  const currentUserId = (user as any)?.id || "u1";
  return <EnhancedFriendsList currentUserId={currentUserId} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 60, paddingHorizontal: 16, paddingBottom: 20 },
  headerTitle: { fontSize: 18, fontWeight: "600", letterSpacing: 1 },
  iconButton: { padding: 8 },
  searchBox: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 48 },
  searchInput: { flex: 1, fontSize: 14, height: "100%" },
  tabContainer: { flexDirection: "row", paddingHorizontal: 24, marginBottom: 20, gap: 12 },
  tab: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  tabText: { fontSize: 14, fontWeight: "500" },
  listContent: { paddingHorizontal: 24, paddingBottom: 40, gap: 16 },
  userCard: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, justifyContent: "center", alignItems: "center", marginRight: 16 },
  userInfo: { flex: 1 },
  name: { fontSize: 16, fontWeight: "600", marginBottom: 2 },
  username: { fontSize: 12, marginBottom: 4 },
  sharedGoals: { fontSize: 11, fontWeight: "600" },
  actionBtnOutline: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  actionBtnTextOutline: { fontSize: 12, fontWeight: "600" },
  requestActions: { flexDirection: "row", gap: 8 },
  iconBtnOutline: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  iconBtnPrimary: { width: 36, height: 36, borderRadius: 8, justifyContent: "center", alignItems: "center" },
});
