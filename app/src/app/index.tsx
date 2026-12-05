import { Redirect } from "expo-router";
import { useAuthStore } from "../store/authStore"; // Проверь правильность пути до стора

export default function AppEntry() {
  const { user, isGuest } = useAuthStore();

  // Если юзер авторизован или зашел как гость -> кидаем в главное приложение
  if (user || isGuest) {
    return <Redirect href="/(tabs)" />;
  }

  // Если данных нет -> кидаем на экран приветствия
  return <Redirect href="/(auth)/login" />;
}
