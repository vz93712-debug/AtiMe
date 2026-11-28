// Проверяет, что правила FE-1…FE-9 из eslint.config.js действительно
// срабатывают. Если правило тихо отвалится при обновлении плагинов,
// этот тест покраснеет раньше, чем в код попадёт нарушение.
const path = require("node:path");
const { ESLint } = require("eslint");

const repoRoot = path.resolve(__dirname, "..");
const fixtureRoot = path.join(__dirname, "fixtures", "layers");

let eslint;
beforeAll(() => {
  process.env.ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH = fixtureRoot;
  // Конфиг подключается через require: динамический import, которым ESLint
  // грузит eslint.config.js сам, внутри Jest недоступен.
  eslint = new ESLint({
    cwd: fixtureRoot,
    overrideConfigFile: true,
    overrideConfig: require(path.join(repoRoot, "eslint.config.js")),
  });
});
afterAll(() => {
  delete process.env.ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH;
});

async function lint(relativePath, code) {
  const [result] = await eslint.lintText(code, {
    filePath: path.join(fixtureRoot, relativePath),
  });
  return result.messages.filter((m) => m.severity === 2).map((m) => m.ruleId);
}

describe("FE-1: слои сверху вниз", () => {
  test("фича импортирует сущность, движок и shared", async () => {
    const code = [
      'import { habitRepo } from "../../entities/habit/repo";',
      'import { engine } from "../../core/engine";',
      'import { Button } from "../../shared/ui";',
      "export const x = [habitRepo, engine, Button];",
    ].join("\n");
    expect(await lint("src/features/alpha/model.ts", code)).toEqual([]);
  });

  test("фича не импортирует другую фичу", async () => {
    const code = 'import { beta } from "../beta";\nexport const x = beta;';
    expect(await lint("src/features/alpha/model.ts", code)).toContain(
      "boundaries/dependencies",
    );
  });

  test("сущность не импортирует фичу", async () => {
    const code = 'import { alpha } from "../../features/alpha";\nexport const x = alpha;';
    expect(await lint("src/entities/habit/model.ts", code)).toContain(
      "boundaries/dependencies",
    );
  });

  test("маршрут не ходит в сущности напрямую", async () => {
    const code = 'import { habitRepo } from "../entities/habit/repo";\nexport const x = habitRepo;';
    expect(await lint("src/app/today.tsx", code)).toContain("boundaries/dependencies");
  });
});

describe("FE-2: размер файлов", () => {
  const lines = (n) => Array.from({ length: n }, (_, i) => `export const v${i} = ${i};`).join("\n");

  test("файл больше 300 строк", async () => {
    expect(await lint("src/features/alpha/big.ts", lines(301))).toContain("max-lines");
  });

  test("маршрут больше 80 строк", async () => {
    expect(await lint("src/app/today.tsx", lines(81))).toContain("max-lines");
  });
});

test("FE-3: any запрещён", async () => {
  expect(await lint("src/features/alpha/model.ts", "export const x: any = 1;")).toContain(
    "@typescript-eslint/no-explicit-any",
  );
});

describe("FE-4: время только через движок", () => {
  test.each(["new Date()", "Date.now()", "Date()"])("%s вне core", async (expr) => {
    expect(await lint("src/features/alpha/model.ts", `export const x = ${expr};`)).toContain(
      "no-restricted-syntax",
    );
  });

  test("в core можно", async () => {
    expect(await lint("src/core/clock.ts", "export const now = () => new Date();")).toEqual([]);
  });
});

test("FE-6: строки в JSX только из словаря", async () => {
  const code = "export const Title = () => <Text>Сегодня</Text>;";
  expect(await lint("src/features/alpha/ui.tsx", code)).toContain("react/jsx-no-literals");
});

describe("FE-9: адреса только в shared/config", () => {
  const code = 'export const API = "https://api.example.com";';

  test("в фиче нельзя", async () => {
    expect(await lint("src/features/alpha/api.ts", code)).toContain("no-restricted-syntax");
  });

  test("в shared/config можно", async () => {
    expect(await lint("src/shared/config/env.ts", code)).toEqual([]);
  });
});
