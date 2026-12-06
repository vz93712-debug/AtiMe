// Разрешение на уведомления (FR-ONB-03). Сами напоминания появятся в срезе
// «Напоминания»; здесь только вопрос к системе, без планирования.
import * as Notifications from "expo-notifications";

export type NotificationPermission = "granted" | "denied";

/**
 * Показывает системный запрос. Если пользователь уже отказал навсегда,
 * система ничего не покажет и ответ будет denied: это не ошибка.
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return "granted";
  if (!current.canAskAgain) return "denied";
  const answer = await Notifications.requestPermissionsAsync();
  return answer.granted ? "granted" : "denied";
}
