import type { ReactNode } from "react";
import {
  Pressable,
  View,
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
  type AccessibilityState,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { makeStyles } from "../theme";

type Props = {
  children: ReactNode;
  /** С обработчиком карточка становится кнопкой и требует подпись. */
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Карточка-отметка (привычка, задача) — checkbox, остальные — button. */
  accessibilityRole?: "button" | "checkbox";
  accessibilityState?: AccessibilityState;
  /** Действия для TalkBack, например двухминутная отметка вместо удержания. */
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Card({
  children,
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = "button",
  accessibilityState,
  accessibilityActions,
  onAccessibilityAction,
  style,
  testID,
}: Props) {
  const styles = useStyles();
  if (!onPress && !onLongPress) {
    return (
      <View style={[styles.card, style]} testID={testID}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      onPress={onPress}
      onLongPress={onLongPress}
      testID={testID}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      {children}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    backgroundColor: t.colors.surfaceRaised,
    borderColor: t.colors.border,
    borderWidth: 1,
    borderRadius: t.radius.lg,
    padding: t.spacing.lg,
    gap: t.spacing.xs,
    minHeight: t.minTouchTarget,
  },
  pressed: { opacity: 0.85 },
}));
