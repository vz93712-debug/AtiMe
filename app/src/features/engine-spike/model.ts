import { EngineError, HabitEngine } from "../../core/engine";

// Суббота 2026-11-28 01:30 MSK (= 2026-11-27T22:30Z): по R-TIME-2 это пятница.
const SAMPLE_MOMENT_MS = 1_795_818_600_000;
const SAMPLE_SETTINGS = { timezone: "Europe/Moscow", dayStart: "04:00" } as const;

export interface EngineSpikeReport {
  apiVersion: number;
  timezone: string;
  today: string;
  sample: string;
}

export type EngineSpikeResult =
  | { ok: true; report: EngineSpikeReport }
  | { ok: false; code: string; message: string };

export function runEngineSpike(): EngineSpikeResult {
  try {
    HabitEngine.assertCompatible();
    const timezone = HabitEngine.deviceTimezone();
    return {
      ok: true,
      report: {
        apiVersion: HabitEngine.apiVersion(),
        timezone,
        today: HabitEngine.today({ timezone, dayStart: "04:00" }),
        sample: HabitEngine.localDate(SAMPLE_MOMENT_MS, SAMPLE_SETTINGS),
      },
    };
  } catch (err: unknown) {
    if (err instanceof EngineError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "unknown", message: String(err) };
  }
}
