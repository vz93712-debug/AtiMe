// Фасад HabitEngine поверх нативного модуля. Сам движок проверяется
// векторами в core/tests; здесь — только перевод типов и ошибок.
import { EngineError, HabitEngine } from "../engine";

jest.mock("atime-core-native", () => {
  class Engine extends Error {
    inner: { code: string; message: string };
    constructor(inner: { code: string; message: string }) {
      super(inner.message);
      this.inner = inner;
    }
  }
  return {
    engineApiVersion: jest.fn(() => 1),
    localDate: jest.fn((moment: bigint, timezone: string) => {
      if (timezone === "Nowhere/Land") {
        throw new Engine({ code: "invalid_timezone", message: "unknown IANA timezone" });
      }
      return `moment=${moment.toString()}`;
    }),
    EngineFfiError: {
      instanceOf: (err: unknown) => err instanceof Engine,
      Engine: { getInner: (err: Engine) => err.inner },
    },
  };
});

const native = jest.requireMock("atime-core-native");
const settings = { timezone: "Europe/Moscow", dayStart: "04:00" };

test("момент передаётся в движок как int64 (BigInt)", () => {
  expect(HabitEngine.localDate(1_795_818_600_000, settings)).toBe("moment=1795818600000");
  expect(native.localDate).toHaveBeenCalledWith(1_795_818_600_000n, "Europe/Moscow", "04:00");
});

test("ошибка движка превращается в EngineError с кодом", () => {
  const call = () => HabitEngine.localDate(0, { timezone: "Nowhere/Land", dayStart: "04:00" });
  expect(call).toThrow(EngineError);
  try {
    call();
  } catch (err) {
    expect((err as EngineError).code).toBe("invalid_timezone");
  }
});

test("несовпадение версии движка обнаруживается при старте", () => {
  native.engineApiVersion.mockReturnValueOnce(2);
  expect(() => HabitEngine.assertCompatible()).toThrow(/expected 1/);
  expect(() => HabitEngine.assertCompatible()).not.toThrow();
});
