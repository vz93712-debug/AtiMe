import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useEffect } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { makeStyles, useTheme } from "../theme";
import { AppText } from "./AppText";
import { useToastStore } from "./toast-store";

const ICON_SIZE = 24;
const BAR_HEIGHT = 64;

export type TabItem = {
  key: string;
  label: string;
  icon: SymbolViewProps["name"];
  /** Число на значке; 0 — без значка. */
  badge?: number;
  /** Подпись для TalkBack, когда есть значок. */
  badgeLabel?: string;
};

type Props = {
  items: readonly TabItem[];
  active: string;
  onSelect: (key: string) => void;
};

/** Нижняя панель вкладок в духе v1: иконка и подпись, активная — акцентом. */
export function TabBar({ items, active, onSelect }: Props) {
  const styles = useStyles();
  const th = useTheme();
  const insets = useSafeAreaInsets();
  const setBottomOffset = useToastStore((s) => s.setBottomOffset);
  const height = BAR_HEIGHT + insets.bottom;

  // Тосты встают над панелью, пока она на экране
  useEffect(() => {
    setBottomOffset(height);
    return () => setBottomOffset(0);
  }, [height, setBottomOffset]);

  return (
    <View accessibilityRole="tablist" style={[styles.bar, { height, paddingBottom: insets.bottom }]}>
      {items.map((item) => {
        const focused = item.key === active;
        const color = focused ? th.colors.accent : th.colors.textSecondary;
        const badge = item.badge ?? 0;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={badge > 0 && item.badgeLabel ? item.badgeLabel : item.label}
            accessibilityState={{ selected: focused }}
            onPress={() => onSelect(item.key)}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            testID={`tab-${item.key}`}
          >
            <View>
              <SymbolView name={item.icon} size={ICON_SIZE} tintColor={color} />
              {badge > 0 ? (
                <View style={styles.badge}>
                  <AppText style={styles.badgeText}>{String(badge)}</AppText>
                </View>
              ) : null}
            </View>
            <AppText style={[styles.label, { color }]} numberOfLines={1}>
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  bar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
    backgroundColor: t.colors.background,
  },
  item: { flex: 1, alignItems: "center", justifyContent: "center", gap: t.spacing.xs, minHeight: t.minTouchTarget },
  pressed: { opacity: 0.7 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: "600" },
  badge: {
    position: "absolute",
    top: -6,
    right: -12,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 11, lineHeight: 14, fontWeight: "700", color: t.colors.onAccent },
}));
