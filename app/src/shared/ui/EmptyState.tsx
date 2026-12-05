import { View } from "react-native";

import { makeStyles } from "../theme";
import { AppText } from "./AppText";
import { Button } from "./Button";

type Action = { label: string; onPress: () => void };

type Props = {
  title: string;
  body?: string;
  action?: Action;
  secondaryAction?: Action;
  testID?: string;
};

/** Пустой список или экран: что здесь будет и что сделать дальше. */
export function EmptyState({ title, body, action, secondaryAction, testID }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.root} testID={testID}>
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      {body ? (
        <AppText tone="secondary" style={styles.center}>
          {body}
        </AppText>
      ) : null}
      {action || secondaryAction ? (
        <View style={styles.actions}>
          {action ? <Button label={action.label} onPress={action.onPress} /> : null}
          {secondaryAction ? (
            <Button
              label={secondaryAction.label}
              onPress={secondaryAction.onPress}
              variant="ghost"
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: {
    alignItems: "center",
    justifyContent: "center",
    gap: t.spacing.md,
    paddingVertical: t.spacing.xxl,
    paddingHorizontal: t.spacing.xl,
  },
  center: { textAlign: "center" },
  actions: { gap: t.spacing.sm, alignSelf: "stretch", marginTop: t.spacing.sm },
}));
