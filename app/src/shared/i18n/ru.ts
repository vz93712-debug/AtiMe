// Все строки интерфейса v2 (FE-6). Ключи группируются по фичам.
export const ru = {
  engineSpike: {
    title: "Движок atime-core",
    apiVersion: "Версия API движка",
    timezone: "Пояс устройства",
    today: "Сегодня (граница дня 04:00)",
    sampleTitle: "Проверка R-TIME-2",
    sampleCaption: "Суббота 28.11.2026, 01:30 по Москве при границе 04:00",
    sampleExpected: "Ожидается 2026-11-27",
    error: "Ошибка движка",
  },
  dbCheck: {
    title: "База данных v2",
    loading: "Открываю базу…",
    error: "Ошибка базы",
    schemaVersion: "Версия схемы",
    timezone: "Пояс в настройках",
    dayStart: "Граница дня",
    uuid: "id настроек — UUIDv7",
    yes: "да",
    no: "нет",
    tables: "Строк в таблицах",
  },
  placeholder: {
    title: "Atime v2",
    body: "Экраны приложения появятся на этапе M1. Пока доступны проверки движка и базы.",
    engineLink: "Проверка движка",
    dbLink: "Проверка базы",
  },
} as const;
