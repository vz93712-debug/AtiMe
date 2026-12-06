import { useState } from "react";
import { View } from "react-native";

import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { Button, TextField } from "../../../shared/ui";
import type { IdentityOption } from "../model/useHabitEditorData";
import { Chip } from "./Chip";

const t = ru.habitEditor.identity;
const TITLE_MAX = 80;

type Props = {
  identities: IdentityOption[];
  selected: string | null;
  onSelect: (id: string) => void;
  /** id новой идентичности; null — не создана (ошибку показал тост). */
  onAdd: (title: string) => Promise<string | null>;
};

/** Идентичность привычки (FR-HAB-01): выбор из активных или новая. */
export function IdentityField({ identities, selected, onSelect, onAdd }: Props) {
  const styles = useStyles();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const showInput = adding || identities.length === 0;

  const submit = async () => {
    if (title.trim() === "" || busy) return;
    setBusy(true);
    const id = await onAdd(title);
    setBusy(false);
    if (id === null) return;
    onSelect(id);
    setTitle("");
    setAdding(false);
  };

  return (
    <View style={styles.root}>
      {identities.length > 0 ? (
        <View style={styles.wrap}>
          {identities.map((identity) => (
            <Chip
              key={identity.id}
              role="radio"
              label={identity.title}
              selected={selected === identity.id}
              onPress={() => onSelect(identity.id)}
            />
          ))}
          {adding ? null : (
            <Chip role="button" label={t.add} selected={false} onPress={() => setAdding(true)} testID="identity-add" />
          )}
        </View>
      ) : null}
      {showInput ? (
        <View style={styles.add}>
          <TextField
            label={t.newLabel}
            placeholder={t.newPlaceholder}
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={() => void submit()}
            maxLength={TITLE_MAX}
            returnKeyType="done"
            testID="identity-input"
          />
          {title.trim() === "" ? null : (
            <Button label={t.create} onPress={() => void submit()} loading={busy} variant="secondary" />
          )}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  root: { gap: th.spacing.md },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: th.spacing.sm },
  add: { gap: th.spacing.sm },
}));
