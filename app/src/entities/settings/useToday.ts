// Текущий локальный день (R-TIME-2). Пересчитывается раз в минуту и при
// возвращении приложения из фона: граница дня могла пройти, пока его не было.
import type { Database } from "@nozbe/watermelondb";
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import type { LocalDate } from "../../core/domain";
import { HabitEngine, type DaySettings } from "../../core/engine";
import { mapSubscribable, useObservable } from "../../shared/lib";
import { createSettingsRepo } from "./repo";

const REFRESH_MS = 60_000;
// Без колонок WatermelonDB сообщает только о появлении и исчезновении строк
const DAY_COLUMNS = ["timezone", "day_start"];

/** Пояс и начало дня из настроек; строка настроек создаётся при первом обращении. */
export function useDaySettings(db: Database): DaySettings | null {
  const repo = useMemo(() => createSettingsRepo(db), [db]);

  useEffect(() => {
    repo.ensure(HabitEngine.deviceTimezone()).catch((err: unknown) => {
      console.error("[settings] настройки не созданы", err);
    });
  }, [repo]);

  const settings = useObservable(
    () =>
      mapSubscribable(repo.query().observeWithColumns(DAY_COLUMNS), (rows) => {
        const first = rows[0];
        return first ? { timezone: first.timezone, dayStart: first.dayStart } : null;
      }),
    [repo],
  );
  return settings ?? null;
}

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

/** Текущий локальный день по настройкам из БД; null, пока они грузятся. */
export function useCurrentDay(db: Database): LocalDate | null {
  return useToday(useDaySettings(db));
}
