// Фасад HabitEngine (DOC-07 §2, FE-4): единственная точка, через которую
// приложение получает даты и правила. Внутри — Rust-движок atime-core
// через Turbo Module atime-core-native (ADR-004). Своей логики здесь нет.
import { EngineFfiError, engineApiVersion, localDate } from "atime-core-native";

/** Версия контракта движка, под которую написан этот фасад. */
export const EXPECTED_ENGINE_API_VERSION = 1;

export type EngineErrorCode =
  | "invalid_timezone"
  | "invalid_day_start"
  | "moment_out_of_range"
  | "engine_version_mismatch";

export class EngineError extends Error {
  readonly code: EngineErrorCode;

  constructor(code: EngineErrorCode, message: string) {
    super(message);
    this.name = "EngineError";
    this.code = code;
  }
}

export interface DaySettings {
  /** IANA, например Europe/Moscow */
  timezone: string;
  /** HH:MM, по умолчанию 04:00 */
  dayStart: string;
}

function callEngine<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err: unknown) {
    if (EngineFfiError.instanceOf(err)) {
      const { code, message } = EngineFfiError.Engine.getInner(err);
      throw new EngineError(code as EngineErrorCode, message);
    }
    throw err;
  }
}

/** Пояс устройства по данным Intl; настройки пользователя важнее. */
function deviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export const HabitEngine = {
  apiVersion(): number {
    return engineApiVersion();
  },

  /** Бросает EngineError, если нативный движок другой версии. */
  assertCompatible(): void {
    const actual = engineApiVersion();
    if (actual !== EXPECTED_ENGINE_API_VERSION) {
      throw new EngineError(
        "engine_version_mismatch",
        `atime-core API ${actual}, expected ${EXPECTED_ENGINE_API_VERSION}`,
      );
    }
  },

  /** Локальный день момента (R-TIME-2). */
  localDate(momentMs: number, settings: DaySettings): string {
    return callEngine(() => localDate(BigInt(momentMs), settings.timezone, settings.dayStart));
  },

  /** Сегодняшний локальный день. Единственное место, где читаются часы. */
  today(settings: DaySettings): string {
    return HabitEngine.localDate(Date.now(), settings);
  },

  deviceTimezone,
};
