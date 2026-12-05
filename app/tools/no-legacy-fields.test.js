// Критерий готовности R5 (DOC-07): в коде нет полей схемы v1.
// Тесты (__tests__) не проверяются: они могут называть эти поля, чтобы
// убедиться в их отсутствии.
const fs = require("node:fs");
const path = require("node:path");

const SRC = path.join(__dirname, "..", "src");
const FORBIDDEN = [
  "quadrant",
  "cron",
  "group_id",
  "current_streak",
  "assignee_id",
  "is_material",
  "time_zone",
];
const PATTERN = new RegExp(`\\b(${FORBIDDEN.join("|")})\\b`, "i");

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === "__tests__" ? [] : sourceFiles(full);
    return /\.(ts|tsx|js|jsx)$/.test(entry.name) ? [full] : [];
  });
}

test("в src нет полей схемы v1 (quadrant, cron, group_id, current_streak …)", () => {
  const hits = sourceFiles(SRC).flatMap((file) =>
    fs
      .readFileSync(file, "utf8")
      .split("\n")
      .map((line, i) => ({ line, i }))
      .filter(({ line }) => PATTERN.test(line))
      .map(
        ({ line, i }) => `${path.relative(SRC, file)}:${i + 1}: ${line.trim()}`,
      ),
  );
  expect(hits).toEqual([]);
});
