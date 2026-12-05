import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronLeft,
  Crown,
  CheckCircle2,
  CreditCard,
  Clock,
} from "lucide-react-native";

// WATERMELON DB
import { withObservables } from "@nozbe/watermelondb/react";
import { Q } from "@nozbe/watermelondb";
import { database } from "../../database";
import Subscription from "../../database/models/Subscription";
import Payment from "../../database/models/Payment";

import { useThemeStore } from "../../store/themeStore";
import { useAuthStore } from "../../store/authStore";
import { PrimaryButton } from "../../components/ui/AuthComponents";

const PLAN_FEATURES = [
  "Unlimited active goals",
  "Advanced analytics & statistics",
  "Priority sync with friends",
  "Custom app icons and themes",
];

const SubscriptionContent = ({
  subscription,
  payments,
}: {
  subscription: Subscription | null;
  payments: Payment[];
}) => {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  // Форматирование даты
  const formatDate = (date?: Date) => {
    if (!date) return "Lifetime";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.iconButton}
        >
          <ChevronLeft size={28} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          Subscription
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}
        >
          CURRENT PLAN
        </Text>

        {subscription && subscription.isActive ? (
          <View
            style={[
              styles.planCard,
              {
                backgroundColor: theme.colors.surfaceCard,
                borderColor: theme.colors.accentPrimary,
              },
            ]}
          >
            <View style={styles.planHeader}>
              <View style={styles.planTitleBox}>
                <Crown size={24} color={theme.colors.accentPrimary} />
                <Text
                  style={[styles.planName, { color: theme.colors.textPure }]}
                >
                  {subscription.plan.toUpperCase()}
                </Text>
              </View>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: theme.colors.accentPrimary + "20" },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: theme.colors.accentPrimary },
                  ]}
                >
                  ACTIVE
                </Text>
              </View>
            </View>

            <View style={styles.renewalInfo}>
              <Clock size={14} color={theme.colors.textSecondary} />
              <Text
                style={[
                  styles.renewalText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Renews automatically on {formatDate(subscription.endAt)}
              </Text>
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.planCard,
              {
                backgroundColor: theme.colors.surfaceCard,
                borderColor: theme.colors.borderMain,
              },
            ]}
          >
            <View style={styles.planTitleBox}>
              <Text style={[styles.planName, { color: theme.colors.textPure }]}>
                Free Plan
              </Text>
            </View>
            <Text
              style={[
                styles.renewalText,
                { color: theme.colors.textSecondary, marginTop: 8 },
              ]}
            >
              Basic features only. Upgrade to unlock the full potential of
              ATIME.
            </Text>
          </View>
        )}

        <View style={styles.featuresList}>
          {PLAN_FEATURES.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <CheckCircle2 size={18} color={theme.colors.accentPrimary} />
              <Text
                style={[styles.featureText, { color: theme.colors.textPure }]}
              >
                {feature}
              </Text>
            </View>
          ))}
        </View>

        <PrimaryButton
          title="Manage Subscription"
          icon={
            <CreditCard
              size={18}
              color={theme.colors.textOnAccent || "#141218"}
            />
          }
          onPress={() => console.log("Manage billing")}
        />

        <Text
          style={[
            styles.sectionLabel,
            { color: theme.colors.textSecondary, marginTop: 40 },
          ]}
        >
          BILLING HISTORY
        </Text>

        {payments.length === 0 ? (
          <Text style={{ color: theme.colors.textSecondary, marginTop: 16 }}>
            No billing history found.
          </Text>
        ) : (
          <View style={styles.historyContainer}>
            {payments
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
              .map((item, index) => (
                <View
                  key={item.id}
                  style={[
                    styles.historyItem,
                    { borderBottomColor: theme.colors.borderLight },
                    index === payments.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <View style={styles.historyLeft}>
                    <Text
                      style={[
                        styles.historyDate,
                        { color: theme.colors.textPure },
                      ]}
                    >
                      {formatDate(item.createdAt)}
                    </Text>
                    <Text
                      style={[
                        styles.historyPlan,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      {item.provider.toUpperCase()} PAYMENT
                    </Text>
                  </View>
                  <View style={styles.historyRight}>
                    <Text
                      style={[
                        styles.historyAmount,
                        { color: theme.colors.textPure },
                      ]}
                    >
                      {item.currency} {item.amount}
                    </Text>
                    <Text
                      style={[
                        styles.historyStatus,
                        {
                          color:
                            item.status === "completed"
                              ? theme.colors.p2
                              : theme.colors.p4,
                        },
                      ]}
                    >
                      {item.status.toUpperCase()}
                    </Text>
                  </View>
                </View>
              ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

// ТЕПЕРЬ МЫ ПРИНИМАЕМ userId ЧЕРЕЗ ПРОПСЫ
const EnhancedSubscriptionContent = withObservables(
  ["userId"],
  ({ userId }: { userId: string }) => ({
    subscription: database
      .get<Subscription>("subscriptions")
      .query(Q.where("user_id", userId), Q.where("is_active", true))
      .observe(),
    payments: database
      .get<Payment>("payments")
      .query(Q.where("user_id", userId))
      .observe(),
  }),
)(({ subscription, payments }: any) => (
  <SubscriptionContent
    subscription={subscription[0] || null}
    payments={payments}
  />
));

export default function SubscriptionScreen() {
  const { user } = useAuthStore();
  const userId = (user as any)?.id || "u1";

  return <EnhancedSubscriptionContent userId={userId} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  headerTitle: { fontSize: 18, fontWeight: "600", letterSpacing: 1 },
  iconButton: { padding: 8 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 60 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 4,
  },
  planCard: { padding: 20, borderRadius: 20, borderWidth: 1, marginBottom: 24 },
  planHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  planTitleBox: { flexDirection: "row", alignItems: "center", gap: 12 },
  planName: { fontSize: 20, fontWeight: "bold" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: "bold", letterSpacing: 0.5 },
  renewalInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
  },
  renewalText: { fontSize: 13 },
  featuresList: { marginBottom: 32, gap: 12, paddingHorizontal: 4 },
  featureItem: { flexDirection: "row", alignItems: "center", gap: 12 },
  featureText: { fontSize: 14, fontWeight: "500" },
  historyContainer: { marginTop: 8 },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  historyLeft: { gap: 4 },
  historyDate: { fontSize: 15, fontWeight: "600" },
  historyPlan: { fontSize: 13 },
  historyRight: { alignItems: "flex-end", gap: 4 },
  historyAmount: { fontSize: 15, fontWeight: "600" },
  historyStatus: { fontSize: 12, fontWeight: "500" },
});
