import { useAuthStore } from "../store/authStore";

const AI_URL = "http://89.150.35.170/api/ai/decompose/";

export const decomposeTask = async (taskText: string): Promise<string[]> => {
  const { token } = useAuthStore.getState();

  const response = await fetch(AI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ text: taskText }),
  });

  if (!response.ok) {
    throw new Error("Ошибка при обработке AI");
  }

  const data = await response.json();
  // Предполагаем, что сервер возвращает { subtasks: ["Шаг 1", "Шаг 2"] }
  return data.subtasks || [];
};
