import { useState } from "react";
import { View } from "react-native";

import { makeStyles } from "../theme";
import { Button } from "./Button";
import { TextField } from "./TextField";

const TITLE_MAX = 200;

type Props = {
  label: string;
  placeholder: string;
  submitLabel: string;
  /** true — запись создана, поле очищается. */
  onAdd: (title: string) => Promise<boolean>;
  testID?: string;
};

/** FR-TSK-01: запись одной строкой, Enter или кнопка создают её. */
export function QuickAdd({ label, placeholder, submitLabel, onAdd, testID = "quick-add-input" }: Props) {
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
          label={label}
          placeholder={placeholder}
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={() => void submit()}
          maxLength={TITLE_MAX}
          returnKeyType="done"
          testID={testID}
        />
      </View>
      {/* Кнопка появляется с текстом: неактивная кнопка в тёмной теме читалась плохо */}
      {empty ? null : <Button label={submitLabel} onPress={() => void submit()} loading={busy} variant="secondary" />}
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  row: { flexDirection: "row", alignItems: "flex-end", gap: th.spacing.sm },
  field: { flex: 1 },
}));
