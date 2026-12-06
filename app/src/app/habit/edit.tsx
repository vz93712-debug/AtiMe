// Редактор привычки: без id — новая привычка, с ?id= — правка (DOC-07).
import { useLocalSearchParams } from "expo-router";

import { HabitEditorScreen } from "../../features/habits";

export default function HabitEdit() {
  const { id, dayPart } = useLocalSearchParams<{ id?: string; dayPart?: string }>();
  return <HabitEditorScreen habitId={id ?? null} dayPart={dayPart ?? null} />;
}
