import { Database } from "@nozbe/watermelondb";
import SQLiteAdapter from "@nozbe/watermelondb/adapters/sqlite";
import { setGenerator } from "@nozbe/watermelondb/utils/common/randomId";
import * as Crypto from "expo-crypto";

// Импорт схемы
import { schema } from "./schema";

// Импорт всех моделей
import User from "./models/User";
import UserSettings from "./models/UserSettings";
import Friend from "./models/Friend";
import Goal from "./models/Goal";
import GoalMember from "./models/GoalMember";
import Stage from "./models/Stage";
import Task from "./models/Task";
import HabitExecution from "./models/HabitExecution";
import Material from "./models/Material";
import Subscription from "./models/Subscription";
import Payment from "./models/Payment";

// 🔥 МЕНЯЕМ ГЕНЕРАТОР ID 🔥
// Заставляем WatermelonDB генерировать стандартные длинные UUIDv4 вместо коротких строк,
// чтобы строгий Django Serializer принимал наши пуши без ошибок.
setGenerator(() => Crypto.randomUUID());

// 1. Создаем адаптер для работы с SQLite (нативной БД устройства)
const adapter = new SQLiteAdapter({
  schema,
  // (Опционально) migrations: migrations, // Сюда мы добавим миграции, когда схема изменится в будущем

  // Рекомендуется включить JSI (JavaScript Interface) для максимальной производительности
  // Это позволяет WatermelonDB общаться с SQLite напрямую, минуя медленный React Native Bridge.
  // Внимание: для Expo может потребоваться настройка expo-build-properties,
  // если JSI вызовет ошибки на этапе сборки — просто закомментируй эту строку.
  jsi: true,

  // Отлов ошибок при инициализации
  onSetUpError: (error: any) => {
    console.error(
      "КРИТИЧЕСКАЯ ОШИБКА: Не удалось запустить WatermelonDB",
      error,
    );
  },
});

// 2. Инициализируем саму базу данных
export const database = new Database({
  adapter,
  modelClasses: [
    User,
    UserSettings,
    Friend,
    Goal,
    GoalMember,
    Stage,
    Task,
    HabitExecution,
    Material,
    Subscription,
    Payment,
  ],
});
