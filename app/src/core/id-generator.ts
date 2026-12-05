// Подключает UUIDv7 как генератор id WatermelonDB (ADR-005). Вызывается один
// раз при открытии нативной БД; в тестах генератор ставится свой.
import { setGenerator } from "@nozbe/watermelondb/utils/common/randomId";
import { getRandomValues } from "expo-crypto";

import { systemClock } from "./clock";
import { uuidv7 } from "./id";

export function installUuidV7Generator(): void {
  setGenerator(() =>
    uuidv7(systemClock.nowMs(), (n) => getRandomValues(new Uint8Array(n))),
  );
}
