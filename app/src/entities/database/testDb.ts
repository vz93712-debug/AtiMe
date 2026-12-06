// БД для тестов репозиториев: LokiJS в памяти, UUIDv7 и управляемые часы.
// В приложение не попадает: импортируется только из тестов.
import type { Database } from "@nozbe/watermelondb";
import LokiJSAdapter from "@nozbe/watermelondb/adapters/lokijs";
import { logger } from "@nozbe/watermelondb/utils/common";
import { setGenerator } from "@nozbe/watermelondb/utils/common/randomId";

import type { Clock } from "../../core/clock";
import { migrations, schema } from "../../core/db";
import { uuidv7 } from "../../core/id";
import { createDatabase } from "./create";

export interface TestClock extends Clock {
  advance(ms: number): void;
}

/** Часы, которые идут только по команде теста. */
export function createTestClock(startMs = 1_795_818_600_000): TestClock {
  let now = startMs;
  return {
    nowMs: () => now,
    advance: (ms) => {
      now += ms;
    },
  };
}

let dbCounter = 0;
logger.silence();

export function createTestDatabase(clock: Clock = createTestClock()): Database {
  setGenerator(() =>
    uuidv7(clock.nowMs(), (n) =>
      globalThis.crypto.getRandomValues(new Uint8Array(n)),
    ),
  );
  dbCounter += 1;
  const adapter = new LokiJSAdapter({
    schema,
    migrations,
    dbName: `atime-test-${dbCounter}`,
    useWebWorker: false,
    useIncrementalIndexedDB: false,
    extraLokiOptions: { autosave: false },
  });
  return createDatabase(adapter);
}

/**
 * Замена движка в тестах репозиториев: расписание принимается как есть.
 * Сами правила расписаний проверяют тесты движка (core/, FR-HAB-03).
 */
export const acceptSchedule = <T>(schedule: T): T => schedule;
