import { Pressable, View } from "react-native";

import { makeStyles } from "../theme";
import { AppText } from "./AppText";

type Props = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
};

/** Короткое сообщение внизу экрана, по желанию с действием «Отменить». */
export function Toast({ message, actionLabel, onAction, testID }: Props) {
  const styles = useStyles();
  return (
    <View
      style={styles.toast}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID={testID}
    >
      <AppText style={styles.message}>{message}</AppText>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <AppText variant="label" style={styles.actionText}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.spacing.sm,
    minHeight: t.minTouchTarget,
    paddingLeft: t.spacing.lg,
    paddingRight: t.spacing.sm,
    paddingVertical: t.spacing.xs,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.inverseSurface,
  },
  message: { flex: 1, color: t.colors.onInverseSurface, paddingVertical: t.spacing.sm },
  action: {
    minHeight: t.minTouchTarget,
    minWidth: t.minTouchTarget,
    paddingHorizontal: t.spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: { color: t.colors.inverseAccent },
  pressed: { opacity: 0.7 },
}));
