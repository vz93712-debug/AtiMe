// https://docs.expo.dev/guides/using-eslint/
// Правила FE-1…FE-9 описаны в DOC-07 «Фронтенд», §2.
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const boundaries = require("eslint-plugin-boundaries");
const globals = require("globals");
// Квадратные скобки в именах маршрутов ([id].tsx) экранируются для glob.
const legacyFiles = require("./eslint.legacy.js").map((f) => f.replace(/[[\]]/g, "\\$&"));

const LEGACY_DIRS = [
  "src/components",
  "src/database",
  "src/hooks",
  "src/store",
  "src/services",
  "src/theme",
];

// FE-1: слои сверху вниз. Элемент — папка слоя, импорты внутри одной фичи
// или сущности считаются внутренними и не проверяются.
const elements = [
  { type: "app", pattern: "src/app" },
  { type: "feature", pattern: "src/features/*", capture: ["name"] },
  { type: "entity", pattern: "src/entities/*", capture: ["name"] },
  { type: "core", pattern: "src/core" },
  { type: "shared", pattern: "src/shared/*", capture: ["segment"] },
  ...LEGACY_DIRS.map((dir) => ({ type: "legacy", pattern: dir })),
];

const allow = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types: to } } },
});

const FE4_MESSAGE =
  "FE-4: даты и время считает только HabitEngine (src/core). Получите их через движок.";
const FE9_MESSAGE = "FE-9: URL и ключи живут только в src/shared/config (из env).";

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      "dist/*",
      "coverage/*",
      "tools/fixtures/**",
      // Код, который генерирует ubrn из Rust-крейта core/ffi
      "modules/atime-core-native/src/**",
      "modules/atime-core-native/android/**",
      "modules/atime-core-native/ios/**",
    ],
  },
  {
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    plugins: { boundaries },
    settings: {
      "boundaries/elements": elements,
      "boundaries/include": ["src/**/*"],
      "import/resolver": {
        typescript: { alwaysTryTypes: true },
        node: true,
      },
    },
    rules: {
      // FE-1
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          message:
            "FE-1: слой «{{from.element.types.[0]}}» не может импортировать «{{to.element.types.[0]}}». Порядок: app → features → entities → core/shared.",
          policies: [
            allow("app", ["feature", "shared"]),
            allow("feature", ["entity", "core", "shared"]),
            allow("entity", ["entity", "core", "shared"]),
            allow("core", ["shared"]),
            allow("shared", ["shared"]),
            allow("legacy", ["app", "feature", "entity", "core", "shared", "legacy"]),
          ],
        },
      ],
      // FE-2
      "max-lines": ["error", { max: 300 }],
      // FE-3 (strict и noUncheckedIndexedAccess — в tsconfig)
      "@typescript-eslint/no-explicit-any": "error",
      // FE-4, FE-9
      "no-restricted-syntax": [
        "error",
        { selector: "NewExpression[callee.name='Date']", message: FE4_MESSAGE },
        { selector: "CallExpression[callee.name='Date']", message: FE4_MESSAGE },
        {
          selector: "MemberExpression[object.name='Date'][property.name='now']",
          message: FE4_MESSAGE,
        },
        { selector: "Literal[value=/^(https?|wss?):\\/\\//]", message: FE9_MESSAGE },
        { selector: "TemplateElement[value.raw=/^(https?|wss?):\\/\\//]", message: FE9_MESSAGE },
      ],
      // FE-6
      "react/jsx-no-literals": ["error", { noStrings: true, ignoreProps: true }],
    },
  },
  {
    // FE-2: маршрут только собирает экран из фич
    files: ["src/app/**/*.{ts,tsx}"],
    rules: { "max-lines": ["error", { max: 80 }] },
  },
  {
    // FE-4: единственное место, где можно трогать часы
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "Literal[value=/^(https?|wss?):\\/\\//]", message: FE9_MESSAGE },
      ],
    },
  },
  {
    // FE-9: единственное место для адресов
    files: ["src/shared/config/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "NewExpression[callee.name='Date']", message: FE4_MESSAGE },
        { selector: "MemberExpression[object.name='Date'][property.name='now']", message: FE4_MESSAGE },
      ],
    },
  },
  {
    // Тесты могут собирать даты для фикстур и использовать литералы
    files: ["src/**/*.test.{ts,tsx}", "src/**/__tests__/**"],
    rules: {
      "no-restricted-syntax": "off",
      "react/jsx-no-literals": "off",
      "max-lines": "off",
    },
  },
  {
    // Инструменты и тесты правил выполняются в Node под Jest
    files: ["tools/**/*.js", "plugins/**/*.js", "*.config.js", "eslint.legacy.js"],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
  },
  {
    // Код v1 до удаления в R5: строгие правила выключены, новые правила
    // React Compiler оставлены предупреждениями, чтобы долг был виден.
    files: legacyFiles,
    rules: {
      "boundaries/dependencies": "off",
      "max-lines": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "no-restricted-syntax": "off",
      "react/jsx-no-literals": "off",
      "react-hooks/refs": "warn",
      "react-hooks/static-components": "warn",
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);
