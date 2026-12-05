// Текущий локальный день (R-TIME-2). Пересчитывается раз в минуту и при
// возвращении приложения из фона: граница дня могла пройти, пока его не было.
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { HabitEngine, type DaySettings } from "../../../core/engine";
import type { LocalDate } from "../../../core/domain";

const REFRESH_MS = 60_000;

export function useToday(settings: DaySettings | null): LocalDate | null {
  const [today, setToday] = useState<LocalDate | null>(null);
  const timezone = settings?.timezone;
  const dayStart = settings?.dayStart;

  useEffect(() => {
    if (timezone === undefined || dayStart === undefined) return undefined;
    const refresh = () => setToday(HabitEngine.today({ timezone, dayStart }));
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [timezone, dayStart]);

  return today;
}
