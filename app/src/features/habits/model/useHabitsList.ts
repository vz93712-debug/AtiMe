// Данные вкладки «Привычки»: активные по частям дня и архив (FE-8).
import type { Database } from "@nozbe/watermelondb";
import { useMemo } from "react";

import { DAY_PARTS, type DayPart } from "../../../core/domain";
import { getDatabase } from "../../../entities/database";
import { createHabitRepo, type Habit } from "../../../entities/habit";
import { mapSubscribable, useObservable } from "../../../shared/lib";

export interface HabitListItem {
  id: string;
  action: string;
  miniAction: string;
  dayPart: DayPart;
  position: number;
}

export interface HabitsList {
  sections: { dayPart: DayPart; habits: HabitListItem[] }[];
  archived: HabitListItem[];
  total: number;
}

const COLUMNS = ["action", "mini_action", "day_part", "position", "archived_at"];

const item = (h: Habit): HabitListItem => ({
  id: h.id,
  action: h.action,
  miniAction: h.miniAction,
  dayPart: h.dayPart,
  position: h.position,
});

/** Части дня в порядке суток, внутри — по позиции; пустые части не показываются. */
export function groupByDayPart(habits: readonly HabitListItem[]): HabitsList["sections"] {
  return DAY_PARTS.map((dayPart) => ({
    dayPart,
    habits: habits.filter((h) => h.dayPart === dayPart).sort((a, b) => a.position - b.position),
  })).filter((s) => s.habits.length > 0);
}

export function useHabitsList(db: Database = getDatabase()): HabitsList | null {
  const repo = useMemo(() => createHabitRepo(db), [db]);
  const active = useObservable(
    () => mapSubscribable(repo.queryActive().observeWithColumns(COLUMNS), (rows) => rows.map(item)),
    [repo],
  );
  const archived = useObservable(
    () => mapSubscribable(repo.queryArchived().observeWithColumns(COLUMNS), (rows) => rows.map(item)),
    [repo],
  );
  return useMemo(() => {
    if (!active || !archived) return null;
    return { sections: groupByDayPart(active), archived, total: active.length + archived.length };
  }, [active, archived]);
}
