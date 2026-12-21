// Вкладка «Инбокс» (FR-TSK-03): лист задачи открывается поверх вкладок.
import { useRouter } from "expo-router";

import { InboxScreen } from "../../features/tasks";

export default function Inbox() {
  const router = useRouter();
  return <InboxScreen onOpenTask={(id) => router.push({ pathname: "/task/[id]", params: { id } })} />;
}
