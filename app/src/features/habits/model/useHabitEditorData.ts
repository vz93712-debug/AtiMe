// Данные редактора привычки: идентичности для выбора, исходные значения
// формы и живое состояние привычки (пауза, архив) в режиме правки.
import type { Database } from "@nozbe/watermelondb";
import { useEffect, useMemo, useState } from "react";

import type { DayPart } from "../../../core/domain";
import { RepoError } from "../../../entities/common";
import { getDatabase } from "../../../entities/database";
import { createHabitRepo } from "../../../entities/habit";
import { createIdentityRepo } from "../../../entities/identity";
import { mapSubscribable, useObservable } from "../../../shared/lib";
import { emptyForm, formFromHabit, type HabitForm, type HabitSnapshot } from "./form";

/** habitId = null — создание новой привычки, dayPart — подсказка части дня. */
export type EditorTarget = { habitId: string | null; dayPart: DayPart | null };

export type IdentityOption = { id: string; title: string };

/** Состояние сохранённой привычки; меняется кнопками паузы и архива. */
export type HabitLiveState = { paused: boolean; archived: boolean };

export type HabitEditorData =
  | { status: "loading" }
  | { status: "not_found" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      initial: HabitForm;
      identities: IdentityOption[];
      /** null при создании. */
      live: HabitLiveState | null;
    };

type Snapshot =
  | { status: "loading" }
  | { status: "found"; habit: HabitSnapshot }
  | { status: "not_found" }
  | { status: "error"; message: string };

const IDENTITY_COLUMNS = ["title", "position"];

function useSnapshot(habitId: string | null, db: Database): Snapshot {
  const [snapshot, setSnapshot] = useState<Snapshot>({ status: "loading" });
  useEffect(() => {
    if (habitId === null) return undefined;
    let alive = true;
    const habits = createHabitRepo(db);
    (async (): Promise<Snapshot> => {
      const habit = await habits.find(habitId);
      const history = await habits.schedulesOf(habitId).fetch();
      const latest = history[history.length - 1];
      if (!latest) return { status: "error", message: `у привычки ${habitId} нет расписания` };
      const { action, miniAction, anchor, dayPart, identityId } = habit;
      return { status: "found", habit: { action, miniAction, anchor, dayPart, identityId, schedule: latest.schedule } };
    })().then(
      (next) => alive && setSnapshot(next),
      (err: unknown) => {
        if (!alive) return;
        if (err instanceof RepoError && err.code === "not_found") setSnapshot({ status: "not_found" });
        else setSnapshot({ status: "error", message: String(err) });
      },
    );
    return () => {
      alive = false;
    };
  }, [habitId, db]);
  return snapshot;
}

export function useHabitEditorData(target: EditorTarget, db: Database = getDatabase()): HabitEditorData {
  const { habitId, dayPart } = target;
  const repos = useMemo(() => ({ habits: createHabitRepo(db), identities: createIdentityRepo(db) }), [db]);
  const snapshot = useSnapshot(habitId, db);

  const identities = useObservable(
    () =>
      mapSubscribable(repos.identities.queryActive().observeWithColumns(IDENTITY_COLUMNS), (rows) =>
        rows.map((r) => ({ id: r.id, title: r.title })),
      ),
    [repos],
  );
  const archived = useObservable(
    () =>
      habitId === null
        ? null
        : mapSubscribable(repos.habits.queryById(habitId).observeWithColumns(["archived_at"]), (rows) =>
            rows[0] ? rows[0].archivedAt !== null : null,
          ),
    [repos, habitId],
  );
  const paused = useObservable(
    () =>
      habitId === null
        ? null
        : mapSubscribable(repos.habits.pausesOf(habitId).observeWithColumns(["to_date"]), (rows) =>
            rows.some((p) => p.toDate === null),
          ),
    [repos, habitId],
  );

  // Исходные значения формы. Форма берёт их один раз при открытии, поэтому
  // новая идентичность, добавленная из формы, их уже не меняет.
  const initial = useMemo((): HabitForm | null => {
    if (identities === undefined) return null;
    if (habitId === null) return emptyForm(dayPart, identities.length === 1 ? (identities[0]?.id ?? null) : null);
    return snapshot.status === "found" ? formFromHabit(snapshot.habit) : null;
  }, [habitId, dayPart, identities, snapshot]);

  if (habitId !== null) {
    if (snapshot.status === "not_found" || archived === null) return { status: "not_found" };
    if (snapshot.status === "error") return snapshot;
  }
  if (initial === null || identities === undefined) return { status: "loading" };
  if (habitId === null) return { status: "ready", initial, identities, live: null };
  if (archived === undefined || archived === null || paused === undefined) return { status: "loading" };
  return { status: "ready", initial, identities, live: { archived, paused } };
}
