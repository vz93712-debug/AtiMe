import { synchronize } from "@nozbe/watermelondb/sync";
import { database } from "./index";
import { useAuthStore } from "../store/authStore";

const API_URL = "http://89.150.35.170/api/sync";

const SYNCABLE_TABLES = [
  "users",
  "user_settings",
  "friends",
  "goals",
  "goal_members",
  "stages",
  "tasks",
  "habit_executions",
  "materials",
  "subscriptions",
  "payments",
];

const EPOCH_START = "1970-01-01T00:00:00Z";

const toMs = (isoString: string | null) => (isoString ? new Date(isoString).getTime() : 0);
const toISO = (ms: number) => new Date(ms).toISOString();

const transformToLocal = (record: any) => {
  const local: any = { ...record };

  if (local.uuid) {
    local.id = local.uuid;
    delete local.uuid;
  }

  const idFields = [
    "invited_by", "user", "user_from", "user_to", "owner",
    "goal", "stage", "task", "assignee", "shared_by",
    "subscription", "group"
  ];

  idFields.forEach((field) => {
    if (local[`${field}_uuid`] !== undefined) {
      local[`${field}_id`] = local[`${field}_uuid`];
      delete local[`${field}_uuid`];
    }
  });

  const dateFields = ["datetime", "created_at", "updated_at", "execution_date", "start_date", "end_date"];
  dateFields.forEach((field) => {
    if (typeof local[field] === "string" && local[field]) {
      local[field] = new Date(local[field]).getTime();
    }
  });

  const textFields = ["description", "text", "time_zone", "cron", "source", "type"];
  textFields.forEach((field) => {
    if (local[field] === "") {
      local[field] = null;
    }
  });

  return local;
};

const transformToBackend = (record: any) => {
  const backend: any = { ...record };

  if (backend.id) {
    backend.uuid = backend.id;
    delete backend.id;
  }

  const idFields = [
    "invited_by", "user", "user_from", "user_to", "owner",
    "goal", "stage", "task", "assignee", "shared_by",
    "subscription", "group"
  ];

  idFields.forEach((field) => {
    if (backend[`${field}_id`] !== undefined) {
      backend[`${field}_uuid`] = backend[`${field}_id`];
      delete backend[`${field}_id`];
    }
  });

  const dateFields = ["datetime", "created_at", "updated_at", "execution_date", "start_date", "end_date"];
  dateFields.forEach((field) => {
    if (typeof backend[field] === "number") {
      backend[field] = toISO(backend[field]);
    }
  });

  const textFields = ["description", "text", "time_zone", "cron", "source", "type"];
  textFields.forEach((field) => {
    if (backend[field] === "") {
      backend[field] = null;
    }
  });

  if (backend.order === null) backend.order = 0;
  if (backend.current_streak === null) backend.current_streak = 0;
  if (backend.quadrant === null) backend.quadrant = 4;

  delete backend._status;
  delete backend._changed;

  return backend;
};

async function safeFetch(url: string, options: any = {}) {
  const { token } = useAuthStore.getState();
  if (!token) throw new Error("No token");

  const headers = {
    ...options.headers,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  return fetch(url, { ...options, headers });
}

let isSyncing = false;

export async function syncData(): Promise<boolean> {
  if (isSyncing) return false;

  const { token } = useAuthStore.getState();
  if (!token) return false;

  isSyncing = true;

  try {
    await synchronize({
      database,
      sendCreatedAsUpdated: true,

      pullChanges: async ({ lastPulledAt }) => {
        const pulledAtIso = lastPulledAt ? toISO(lastPulledAt) : EPOCH_START;

        const response = await safeFetch(`${API_URL}/pull/?last_pulled_at=${pulledAtIso}`, {
          method: "GET",
        });

        if (!response.ok) {
          throw new Error(await response.text());
        }

        const { changes, timestamp } = await response.json();
        const localChanges: any = {};

        for (const table of SYNCABLE_TABLES) {
          localChanges[table] = { created: [], updated: [], deleted: [] };
        }

        if (changes) {
          for (const table of Object.keys(changes)) {
            if (SYNCABLE_TABLES.includes(table)) {
              localChanges[table] = {
                created: [],
                updated: [
                  ...(changes[table].created || []).map(transformToLocal),
                  ...(changes[table].updated || []).map(transformToLocal),
                ],
                deleted: changes[table].deleted || [],
              };
            }
          }
        }
        return { changes: localChanges, timestamp: toMs(timestamp) as number };
      },

      pushChanges: async ({ changes }) => {
        const hasChanges = Object.values(changes).some(
          (table: any) =>
            table.created.length > 0 ||
            table.updated.length > 0 ||
            table.deleted.length > 0
        );

        if (!hasChanges) return;

        const rawLastPushedAt = await database.adapter.getLocal("__last_pushed_at");
        const lastPushedAtIso = rawLastPushedAt || EPOCH_START;

        const backendPayload: any = { last_pushed_at: lastPushedAtIso };
        let hasActualChanges = false;

        for (const table of Object.keys(changes)) {
          if (!SYNCABLE_TABLES.includes(table)) continue;

          const tableChanges = (changes as Record<string, any>)[table];
          const created = tableChanges.created.map(transformToBackend);
          const updated = tableChanges.updated.map(transformToBackend);
          const deleted = tableChanges.deleted;

          if (created.length > 0 || updated.length > 0 || deleted.length > 0) {
            hasActualChanges = true;
            backendPayload[table] = { created, updated, deleted };
          }
        }

        if (!hasActualChanges) return;

        const response = await safeFetch(`${API_URL}/push/`, {
          method: "POST",
          body: JSON.stringify(backendPayload),
        });

        if (!response.ok) {
          throw new Error(await response.text());
        }

        const { timestamp } = await response.json();
        await database.adapter.setLocal("__last_pushed_at", timestamp);
      },
    });

    return true;
  } catch (error) {
    return false;
  } finally {
    isSyncing = false;
  }
}
