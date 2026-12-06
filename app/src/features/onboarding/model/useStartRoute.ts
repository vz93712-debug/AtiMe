// Куда ведёт запуск приложения (FR-ONB-01): пока не создано ни одной
// привычки — онбординг; идентичность уже есть — сразу шаг привычки.
import type { Database } from "@nozbe/watermelondb";
import { useEffect, useState } from "react";

import { getDatabase } from "../../../entities/database";
import { createHabitRepo } from "../../../entities/habit";
import { createIdentityRepo } from "../../../entities/identity";

export type StartRoute = "/today" | "/onboarding/identity" | "/onboarding/habit";

export async function resolveStartRoute(db: Database): Promise<StartRoute> {
  if (await createHabitRepo(db).everCreated()) return "/today";
  const identities = await createIdentityRepo(db).queryActive().fetchCount();
  return identities > 0 ? "/onboarding/habit" : "/onboarding/identity";
}

/** null, пока база не ответила. Ошибка базы ведёт на «Сегодня»: там она видна. */
export function useStartRoute(db: Database = getDatabase()): StartRoute | null {
  const [route, setRoute] = useState<StartRoute | null>(null);
  useEffect(() => {
    let alive = true;
    resolveStartRoute(db).then(
      (next) => alive && setRoute(next),
      (err: unknown) => {
        console.error("[start] не удалось проверить онбординг", err);
        if (alive) setRoute("/today");
      },
    );
    return () => {
      alive = false;
    };
  }, [db]);
  return route;
}
