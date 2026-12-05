// UUIDv7 (RFC 9562), ADR-005: id генерирует клиент, первые 48 бит — момент
// создания в мс, поэтому id сортируются по времени.

/** Возвращает n случайных байт. */
export type RandomBytes = (n: number) => Uint8Array;

const HEX: string[] = Array.from({ length: 256 }, (_, i) =>
  i.toString(16).padStart(2, "0"),
);

export function uuidv7(nowMs: number, randomBytes: RandomBytes): string {
  if (!Number.isSafeInteger(nowMs) || nowMs < 0 || nowMs >= 2 ** 48) {
    throw new RangeError(`uuidv7: момент вне 48 бит: ${nowMs}`);
  }
  const bytes = randomBytes(16);
  if (bytes.length !== 16) {
    throw new RangeError("uuidv7: нужно 16 случайных байт");
  }
  let ms = nowMs;
  for (let i = 5; i >= 0; i -= 1) {
    bytes[i] = ms % 256;
    ms = Math.floor(ms / 256);
  }
  bytes[6] = 0x70 | ((bytes[6] ?? 0) & 0x0f); // версия 7
  bytes[8] = 0x80 | ((bytes[8] ?? 0) & 0x3f); // вариант RFC 9562
  const hex = Array.from(bytes, (b) => HEX[b] ?? "00").join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export const UUID_V7_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
