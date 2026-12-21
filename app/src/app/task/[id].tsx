// Лист задачи поверх текущего экрана (прозрачная модалка, см. корневой макет).
import { useLocalSearchParams, useRouter } from "expo-router";

import { TaskSheetScreen } from "../../features/tasks";

export default function TaskSheet() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TaskSheetScreen taskId={id} onClose={() => router.back()} />;
}
