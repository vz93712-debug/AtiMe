import { useEffect } from "react";
import { AccessibilityInfo, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { makeStyles } from "../theme";
import { Toast } from "./Toast";
import { useToastStore } from "./toast-store";

/** Место для тостов поверх всех экранов; ставится один раз в корневом макете. */
export function ToastHost() {
  const current = useToastStore((s) => s.current);
  const hide = useToastStore((s) => s.hide);
  const bottomOffset = useToastStore((s) => s.bottomOffset);
  const insets = useSafeAreaInsets();
  const styles = useStyles();

  useEffect(() => {
    if (!current) return;
    // На Android тост озвучивает live region, на iOS — явное объявление.
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(current.message);
    const timer = setTimeout(() => hide(current.id), current.durationMs);
    return () => clearTimeout(timer);
  }, [current, hide]);

  if (!current) return null;

  const { onAction } = current;
  const handleAction = onAction
    ? () => {
        hide(current.id);
        onAction();
      }
    : undefined;

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: Math.max(insets.bottom, bottomOffset) }]}>
      <Toast
        key={current.id}
        message={current.message}
        actionLabel={current.actionLabel}
        onAction={handleAction}
        testID="toast"
      />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  host: {
    position: "absolute",
    left: 0,
    right: 0,
    paddingHorizontal: t.spacing.lg,
    paddingBottom: t.spacing.lg,
  },
}));
