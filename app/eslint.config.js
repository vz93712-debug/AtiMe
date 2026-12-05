// https://docs.expo.dev/guides/using-eslint/
// Правила FE-1…FE-9 описаны в DOC-07 «Фронтенд», §2.
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const boundaries = require("eslint-plugin-boundaries");
const globals = require("globals");
// FE-1: слои сверху вниз. Элемент — папка слоя, импорты внутри одной фичи
// или сущности считаются внутренними и не проверяются.
const elements = [
  { type: "app", pattern: "src/app" },
  { type: "feature", pattern: "src/features/*", capture: ["name"] },
  { type: "entity", pattern: "src/entities/*", capture: ["name"] },
  { type: "core", pattern: "src/core" },
  { type: "shared", pattern: "src/shared/*", capture: ["segment"] },
];

const allow = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types: to } } },
});

const FE4_MESSAGE =
  "FE-4: даты и время считает только HabitEngine (src/core). Получите их через движок.";
const FE7_MESSAGE =
  "FE-7: цвета только из токенов темы (src/shared/theme): useTheme() или makeStyles().";
const FE9_MESSAGE = "FE-9: URL и ключи живут только в src/shared/config (из env).";

// Наборы запретов для no-restricted-syntax. Правило одно, поэтому в каждом
// override список собирается заново из нужных наборов.
const FE4 = [
  { selector: "NewExpression[callee.name='Date']", message: FE4_MESSAGE },
  { selector: "CallExpression[callee.name='Date']", message: FE4_MESSAGE },
  {
    selector: "MemberExpression[object.name='Date'][property.name='now']",
    message: FE4_MESSAGE,
  },
];
const FE7 = [
  // #RGB, #RGBA, #RRGGBB, #RRGGBBAA и функции цвета в любом месте
  {
    selector: "Literal[value=/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]",
    message: FE7_MESSAGE,
  },
  { selector: "Literal[value=/^(?:rgba?|hsla?)\\(/i]", message: FE7_MESSAGE },
  // Именованные цвета в стилях и пропсах: color: "red", tintColor="white"
  {
    selector:
      "Property[key.name=/[cC]olor$/][value.type='Literal'][value.value!='transparent']",
    message: FE7_MESSAGE,
  },
  {
    selector: "JSXAttribute[name.name=/[cC]olor$/][value.type='Literal']",
    message: FE7_MESSAGE,
  },
];
const FE9 = [
  { selector: "Literal[value=/^(https?|wss?):\\/\\//]", message: FE9_MESSAGE },
  { selector: "TemplateElement[value.raw=/^(https?|wss?):\\/\\//]", message: FE9_MESSAGE },
];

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
          ],
        },
      ],
      // FE-2
      "max-lines": ["error", { max: 300 }],
      // FE-3 (strict и noUncheckedIndexedAccess — в tsconfig)
      "@typescript-eslint/no-explicit-any": "error",
      // FE-4, FE-7, FE-9
      "no-restricted-syntax": ["error", ...FE4, ...FE7, ...FE9],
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
    rules: { "no-restricted-syntax": ["error", ...FE7, ...FE9] },
  },
  {
    // FE-9: единственное место для адресов
    files: ["src/shared/config/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...FE4, ...FE7] },
  },
  {
    // FE-7: единственное место для цветов
    files: ["src/shared/theme/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...FE4, ...FE9] },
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
    files: ["tools/**/*.js", "plugins/**/*.js", "*.config.js"],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
  },
]);
