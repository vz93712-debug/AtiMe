import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Button, Card, Screen, showToast } from "../../../shared/ui";
import { runDbCheck, type DbCheckReport } from "../model";
import { seedSampleData } from "../seed";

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
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });

  const check = useCallback(() => {
    let alive = true;
    runDbCheck().then(
      (report) => alive && setState({ status: "ok", report }),
      (err: unknown) => alive && setState({ status: "error", message: String(err) }),
    );
    return () => {
      alive = false;
    };
  }, []);
  useEffect(check, [check]);

  const seed = async () => {
    try {
      showToast({ message: (await seedSampleData()) ? t.seeded : t.seedSkipped });
      check();
    } catch (err: unknown) {
      setState({ status: "error", message: String(err) });
    }
  };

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
          <Button label={t.seed} onPress={() => void seed()} variant="secondary" />
          <Button label={t.openToday} onPress={() => router.push("/today")} variant="ghost" />
          {state.report.habits.length > 0 ? <AppText variant="heading">{t.habits}</AppText> : null}
          {state.report.habits.map((h) => (
            <Button
              key={h.id}
              label={format(t.editHabit, { action: h.action })}
              onPress={() => router.push({ pathname: "/habit/edit", params: { id: h.id } })}
              variant="ghost"
            />
          ))}
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((th) => ({
  row: { gap: th.spacing.xs, paddingVertical: th.spacing.xs },
  value: { fontSize: 18, fontVariant: ["tabular-nums"] },
}));
