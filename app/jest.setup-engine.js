/* global jest */
// В Jest нет нативного модуля движка: atime-core-native подменяется
// сгенерированными привязками без установки Rust-крейта. Вызов функции
// движка в тесте упадёт, поэтому тесты, которым движок нужен, мокают его
// сами (jest.mock в файле теста заменяет эту подмену).
jest.mock("atime-core-native", () =>
  jest.requireActual("atime-core-native/src/generated/atime_core_ffi"),
);
