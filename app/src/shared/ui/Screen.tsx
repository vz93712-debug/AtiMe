import type { ReactNode } from "react";
import { ScrollView, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { makeStyles } from "../theme";

type Props = {
  children: ReactNode;
  /** Прокрутка содержимого; по умолчанию включена. */
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
};

const DEFAULT_EDGES: Edge[] = ["top", "bottom"];

/** Корень экрана: фон темы, отступы safe area и поля по краям. */
export function Screen({ children, scroll = true, edges = DEFAULT_EDGES, contentStyle, testID }: Props) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.root} edges={edges} testID={testID}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  content: { padding: t.spacing.xl, gap: t.spacing.md, flexGrow: 1 },
  fill: { flex: 1 },
}));
