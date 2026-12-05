import { useMemo } from "react";
import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, Card, Screen } from "../../../shared/ui";
import { runEngineSpike } from "../model";

const t = ru.dev.engineSpike;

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

/** Экран спайка R4: доказывает, что Rust-движок вызывается из release-сборки. */
export function EngineSpikeScreen() {
  const result = useMemo(() => runEngineSpike(), []);
  const errorText = result.ok ? null : `${result.code}: ${result.message}`;

  return (
    <Screen>
      <AppText variant="title">{t.title}</AppText>
      {result.ok ? (
        <>
          <Card>
            <Row label={t.apiVersion} value={String(result.report.apiVersion)} />
            <Row label={t.timezone} value={result.report.timezone} />
            <Row label={t.today} value={result.report.today} />
          </Card>
          <AppText variant="heading">{t.sampleTitle}</AppText>
          <AppText variant="caption" tone="secondary">
            {t.sampleCaption}
          </AppText>
          <Card>
            <Row label={t.sampleExpected} value={result.report.sample} />
          </Card>
        </>
      ) : (
        <Card>
          <AppText tone="danger">{t.error}</AppText>
          <AppText testID={t.error}>{errorText}</AppText>
        </Card>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((th) => ({
  row: { gap: th.spacing.xs, paddingVertical: th.spacing.xs },
  value: { fontSize: 18, fontVariant: ["tabular-nums"] },
}));
