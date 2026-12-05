import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ru } from "../../../shared/i18n/ru";
import { runEngineSpike } from "../model";

const t = ru.engineSpike;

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

/** Экран спайка R4: доказывает, что Rust-движок вызывается из release-сборки. */
export function EngineSpikeScreen() {
  const result = useMemo(() => runEngineSpike(), []);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t.title}</Text>
        {result.ok ? (
          <>
            <Row
              label={t.apiVersion}
              value={String(result.report.apiVersion)}
            />
            <Row label={t.timezone} value={result.report.timezone} />
            <Row label={t.today} value={result.report.today} />
            <Text style={styles.subtitle}>{t.sampleTitle}</Text>
            <Text style={styles.caption}>{t.sampleCaption}</Text>
            <Row label={t.sampleExpected} value={result.report.sample} />
          </>
        ) : (
          <Row label={t.error} value={`${result.code}: ${result.message}`} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Временная палитра спайка; токены темы появятся в R6 (FE-7).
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
  caption: { fontSize: 14, color: "#C7C7C7" },
  row: { gap: 4 },
  label: { fontSize: 13, color: "#C7C7C7" },
  value: { fontSize: 18, color: "#FFFFFF", fontVariant: ["tabular-nums"] },
});
