import { useEffect, useState } from "react";
import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Card, Screen } from "../../../shared/ui";
import { runDbCheck, type DbCheckReport } from "../model";

const t = ru.dev.dbCheck;

type State =
  | { status: "loading" }
  | { status: "ok"; report: DbCheckReport }
  | { status: "error"; message: string };

function Row({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
      <AppText style={styles.value} testID={label}>
        {value}
      </AppText>
    </View>
  );
}

/** Экран проверки R5: схема v1 открывается на устройстве, id — UUIDv7. */
export function DbCheckScreen() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let alive = true;
    runDbCheck().then(
      (report) => alive && setState({ status: "ok", report }),
      (err: unknown) => alive && setState({ status: "error", message: String(err) }),
    );
    return () => {
      alive = false;
    };
  }, []);

  return (
    <Screen>
      <AppText variant="title">{t.title}</AppText>
      {state.status === "loading" && <AppText tone="secondary">{t.loading}</AppText>}
      {state.status === "error" && (
        <Card>
          <AppText tone="danger">{t.error}</AppText>
          <AppText testID={t.error}>{state.message}</AppText>
        </Card>
      )}
      {state.status === "ok" && (
        <>
          <Card>
            <Row label={t.schemaVersion} value={String(state.report.schemaVersion)} />
            <Row label={t.timezone} value={state.report.timezone} />
            <Row label={t.dayStart} value={state.report.dayStart} />
            <Row label={t.uuid} value={state.report.settingsIdIsUuidV7 ? t.yes : t.no} />
          </Card>
          <AppText variant="heading">{t.tables}</AppText>
          <Card>
            {state.report.counts.map((c) => (
              <Row key={c.table} label={c.table} value={String(c.rows)} />
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((th) => ({
  row: { gap: th.spacing.xs, paddingVertical: th.spacing.xs },
  value: { fontSize: 18, fontVariant: ["tabular-nums"] },
}));
