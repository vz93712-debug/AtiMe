// Запись идентичностей (FE-5): одна операция — одна транзакция database.write.
import { Q, type Database, type Query } from "@nozbe/watermelondb";

import { systemClock, type Clock } from "../../core/clock";
import { MAX_ACTIVE_IDENTITIES } from "../../core/domain";
import { RepoError, requireText } from "../common";
import type { Habit } from "../habit/model";
import { Identity } from "./model";

const TITLE_MAX = 80;

export function createIdentityRepo(db: Database, clock: Clock = systemClock) {
  const collection = db.get<Identity>(Identity.table);

  const notDeleted = Q.where("deleted_at", null);
  const active = [notDeleted, Q.where("archived_at", null)];

  async function find(id: string): Promise<Identity> {
    const [found] = await collection
      .query(Q.where("id", id), notDeleted)
      .fetch();
    if (!found) throw new RepoError("not_found", `identity ${id} не найдена`);
    return found;
  }

  async function ensureRoomForActive(): Promise<void> {
    const count = await collection.query(...active).fetchCount();
    if (count >= MAX_ACTIVE_IDENTITIES) {
      throw new RepoError(
        "too_many_identities",
        `активных идентичностей уже ${count}, максимум ${MAX_ACTIVE_IDENTITIES}`,
      );
    }
  }

  return {
    find,

    /** Активные идентичности по порядку (реактивный запрос для UI, FE-8). */
    queryActive(): Query<Identity> {
      return collection.query(...active, Q.sortBy("position", Q.asc));
    },

    queryArchived(): Query<Identity> {
      return collection.query(
        notDeleted,
        Q.where("archived_at", Q.notEq(null)),
        Q.sortBy("position", Q.asc),
      );
    },

    async create(title: string): Promise<Identity> {
      const clean = requireText("title", title, 1, TITLE_MAX);
      return db.write(async () => {
        await ensureRoomForActive();
        const last = await collection
          .query(notDeleted, Q.sortBy("position", Q.desc), Q.take(1))
          .fetch();
        const position = (last[0]?.position ?? -1) + 1;
        return collection.create((r) => {
          r.title = clean;
          r.position = position;
          r.archivedAt = null;
          r.deletedAt = null;
        });
      });
    },

    async rename(id: string, title: string): Promise<void> {
      const clean = requireText("title", title, 1, TITLE_MAX);
      await db.write(async () => {
        const identity = await find(id);
        await identity.update((r) => {
          r.title = clean;
        });
      });
    },

    async archive(id: string): Promise<void> {
      await db.write(async () => {
        const identity = await find(id);
        await identity.update((r) => {
          r.archivedAt = clock.nowMs();
        });
      });
    },

    async unarchive(id: string): Promise<void> {
      await db.write(async () => {
        const identity = await find(id);
        if (identity.archivedAt === null) return;
        await ensureRoomForActive();
        await identity.update((r) => {
          r.archivedAt = null;
        });
      });
    },

    /** R-DEL-1: мягкое удаление. Привычки идентичности удаляются вместе с ней. */
    async remove(id: string): Promise<void> {
      await db.write(async () => {
        const identity = await find(id);
        const now = clock.nowMs();
        const habits = await db
          .get<Habit>("habits")
          .query(Q.where("identity_id", id), notDeleted)
          .fetch();
        await db.batch(
          identity.prepareUpdate((r) => {
            r.deletedAt = now;
          }),
          ...habits.map((h) =>
            h.prepareUpdate((r) => {
              r.deletedAt = now;
            }),
          ),
        );
      });
    },
  };
}

export type IdentityRepo = ReturnType<typeof createIdentityRepo>;
