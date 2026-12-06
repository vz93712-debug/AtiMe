import { useState } from "react";
import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { Button, TextField } from "../../../shared/ui";

const t = ru.today.quickAdd;
const TITLE_MAX = 200;

type Props = {
  onAdd: (title: string) => Promise<boolean>;
};

/** FR-TSK-01: задача одной строкой, Enter или кнопка создают её в инбоксе. */
export function QuickAddTask({ onAdd }: Props) {
  const styles = useStyles();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const empty = title.trim().length === 0;

  const submit = async () => {
    if (empty || busy) return;
    setBusy(true);
    const ok = await onAdd(title);
    setBusy(false);
    if (ok) setTitle("");
  };

  return (
    <View style={styles.row}>
      <View style={styles.field}>
        <TextField
          label={t.label}
          placeholder={t.placeholder}
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={() => void submit()}
          maxLength={TITLE_MAX}
          returnKeyType="done"
          testID="quick-add-input"
        />
      </View>
      {/* Кнопка появляется с текстом: неактивная кнопка в тёмной теме читалась плохо */}
      {empty ? null : <Button label={t.submit} onPress={() => void submit()} loading={busy} variant="secondary" />}
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  row: { flexDirection: "row", alignItems: "flex-end", gap: th.spacing.sm },
  field: { flex: 1 },
}));
