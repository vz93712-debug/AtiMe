import { UUID_V7_RE, uuidv7 } from "../id";

const rnd = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));

describe("uuidv7", () => {
  test("формат RFC 9562: версия 7 и вариант 10xx", () => {
    for (let i = 0; i < 100; i += 1) {
      expect(uuidv7(1_795_818_600_000 + i, rnd)).toMatch(UUID_V7_RE);
    }
  });

  test("первые 48 бит — момент в мс", () => {
    const id = uuidv7(0x0123456789ab, () => new Uint8Array(16));
    expect(id.startsWith("01234567-89ab-7000-8000-")).toBe(true);
  });

  test("id сортируются по времени создания", () => {
    const ids = [3, 1, 2].map((d) => uuidv7(1_795_818_600_000 + d, rnd));
    expect([...ids].sort()).toEqual([ids[1], ids[2], ids[0]]);
  });

  test("момент вне 48 бит — ошибка", () => {
    expect(() => uuidv7(-1, rnd)).toThrow(RangeError);
    expect(() => uuidv7(2 ** 48, rnd)).toThrow(RangeError);
  });
});
