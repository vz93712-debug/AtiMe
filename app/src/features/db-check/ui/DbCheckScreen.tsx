import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ru } from "../../../shared/i18n/ru";
import { runDbCheck, type DbCheckReport } from "../model";

const t = ru.dbCheck;

type State =
  | { status: "loading" }
  | { status: "ok"; report: DbCheckReport }
  | { status: "error"; message: string };

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} testID={label}>
        {value}
      </Text>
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
      (err: unknown) =>
        alive && setState({ status: "error", message: String(err) }),
    );
    return () => {
      alive = false;
    };
  }, []);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t.title}</Text>
        {state.status === "loading" && (
          <Text style={styles.label}>{t.loading}</Text>
        )}
        {state.status === "error" && (
          <Row label={t.error} value={state.message} />
        )}
        {state.status === "ok" && (
          <>
            <Row
              label={t.schemaVersion}
              value={String(state.report.schemaVersion)}
            />
            <Row label={t.timezone} value={state.report.timezone} />
            <Row label={t.dayStart} value={state.report.dayStart} />
            <Row
              label={t.uuid}
              value={state.report.settingsIdIsUuidV7 ? t.yes : t.no}
            />
            <Text style={styles.subtitle}>{t.tables}</Text>
            {state.report.counts.map((c) => (
              <Row key={c.table} label={c.table} value={String(c.rows)} />
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Временная палитра dev-экрана; токены темы появятся в R6 (FE-7).
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#121212" },
  container: { padding: 24, gap: 12, flexGrow: 1 },
  title: { fontSize: 22, fontWeight: "700", color: "#FFFFFF", marginBottom: 8 },
  subtitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
    marginTop: 16,
  },
  row: { gap: 4 },
  label: { fontSize: 13, color: "#C7C7C7" },
  value: { fontSize: 18, color: "#FFFFFF", fontVariant: ["tabular-nums"] },
});
