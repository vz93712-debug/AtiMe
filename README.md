# AtiMe

> Идёт перезапуск проекта (Atime v2). Состояние после IT-Планеты сохранено тегом `v0-it-planeta`.
> Разделы до «Обзора» описывают текущее состояние репозитория. Начиная с «Обзора», текст описывает
> архитектуру v1 и будет заменён по мере рефакторинга.

## Структура репозитория

```text
app/        Expo-клиент (React Native, TypeScript, WatermelonDB)
core/       atime-core — движок правил на Rust (ADR-004), core/ffi — привязки UniFFI
contracts/  openapi.yaml — единственный источник API-контракта
docs/       проектная документация v2
```

Позже здесь появятся `sync/` (Rust-сервис синхронизации), `server/` (Django) и `infra/`.

## Быстрый старт: клиент

Нужны Node.js 22 или новее, JDK 17 и Android SDK (проще всего поставить Android Studio).
Приложение использует WatermelonDB с нативным JSI-модулем, поэтому Expo Go не подходит:
запускается только dev-сборка.

```bash
cd app
npm ci                  # без --legacy-peer-deps и --force
npx expo run:android    # собрать dev-сборку и поставить на эмулятор или телефон
npm start               # следующие запуски: только Metro, сборка уже стоит
```

Проверки, которые должны проходить перед каждым PR:

```bash
npm run typecheck       # tsc --noEmit
npm run lint            # ESLint с правилами FE-1…FE-9
npm test                # Jest
```

Сервер v1 (`89.150.35.170`) отключён. Вход по почте и синхронизация не работают,
используйте режим «Try as Guest (Local)»: все данные хранятся на устройстве.

## Быстрый старт: движок

Нужен Rust stable (версию фиксирует `rust-toolchain.toml`).

```bash
cargo test              # из корня репозитория
cargo clippy --all-targets -- -D warnings
cargo fmt --check
```

## Движок в приложении (спайк R4)

`atime-core` попадает в приложение как Turbo Module `app/modules/atime-core-native`:
крейт `core/ffi` экспортирует функции через UniFFI, а `uniffi-bindgen-react-native`
(ubrn) собирает статическую библиотеку для каждого ABI и генерирует обвязку на TS и C++.
Сгенерированная обвязка лежит в репозитории, собранные `.a` — нет.

Один раз на машине разработчика:

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
cargo install cargo-ndk
export ANDROID_NDK_HOME="$ANDROID_HOME/ndk/<версия>"
# cargo-ndk ставится в ~/.cargo/bin. Если rustup из Homebrew, ~/.cargo/env нет,
# поэтому каталог добавляем в PATH сами.
export PATH="$HOME/.cargo/bin:$PATH"
# Gradle 9 нужен JDK 17+. На Mac проще всего взять JDK из Android Studio.
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
```

Перед нативной сборкой приложения и после каждого изменения в `core/`:

```bash
cd app
npm run engine:android            # cargo ndk + обновление обвязки
npx expo run:android --variant release
adb shell am start -a android.intent.action.VIEW -d "atime://dev/engine"
```

Экран `atime://dev/engine` показывает версию движка, сегодняшний локальный день
и проверку правила R-TIME-2.

Та же сборка идёт в GitHub Actions (`.github/workflows/android.yml`): на каждом push
в `main`, в PR с изменениями в `core/`, `app/modules/`, `app/plugins/`, `app.json` или
зависимостях, и вручную через «Run workflow». Release APK под arm64-v8a лежит в
артефактах прогона 14 дней, его можно поставить на телефон.

ABI задаются в двух местах, и списки должны совпадать: `buildArchs` в `app/app.json`
и `android.targets` в `ubrn.config.yaml`. Сейчас это arm64-v8a, armeabi-v7a и x86_64.

ubrn форматирует сгенерированный C++ через `clang-format`. Если его нет в PATH,
`npm run engine:android` переписывает `cpp/generated` с другими переносами и порядком
`#include`, и diff получается большим, хотя код тот же. Перед коммитом прогоните
обвязку через `clang-format` из NDK, тогда при неизменном `core/` файлы совпадут
с закоммиченными байт в байт (команда из каталога `app`):

```bash
"$ANDROID_NDK_HOME"/toolchains/llvm/prebuilt/*/bin/clang-format -i \
  modules/atime-core-native/cpp/generated/*.cpp modules/atime-core-native/cpp/generated/*.hpp
```

## Контракт API

```bash
cd contracts && npx @redocly/cli lint openapi.yaml
```

## Обзор
AtiMe — это приложение для повышения продуктивности, отслеживания целей и совместной работы, построенное на архитектуре offline-first с использованием React Native и Expo. Основой архитектуры является локальное хранение данных через WatermelonDB, что обеспечивает мгновенный отклик интерфейса и доступность приложения без подключения к сети, а также кастомный механизм двунаправленной синхронизации с централизованным бэкендом.

## Технологический стек
* **Фреймворк**: React Native, Expo (SDK 50+), Expo Router
* **Язык**: TypeScript
* **Локальная БД**: WatermelonDB (адаптер SQLite)
* **Управление состоянием**: Zustand (Auth, Theme, Wizard)
* **Анимации**: React Native Reanimated
* **Аутентификация**: JWT (Access/Refresh токены), Google Sign-In, Гостевой/Локальный режим
* **Иконки**: Lucide React Native

## Архитектура ядра

### 1. Offline-First и Синхронизация
Все операции чтения и записи выполняются в локальной инстанции WatermelonDB. Данные синхронизируются с бэкендом (`http://89.150.35.170/api`) с использованием встроенной функции `synchronize` из WatermelonDB.

* **PUSH**: Извлекает локально созданные, обновленные и удаленные записи и отправляет их на бэкенд. Вызывается неявно после любой транзакции, изменяющей локальную базу данных.
* **PULL**: Запрашивает инкрементальные изменения с бэкенда, используя временную метку `last_pulled_at`.
* **Auto-Sync**: Управляется хуком `useAutoSync`, который срабатывает при изменении состояния приложения (например, при возврате в активный режим) или через заданные интервалы времени.

### 2. Процесс аутентификации
Приложение поддерживает стандартную аутентификацию (Email/Пароль), Google OAuth и «Гостевой режим».

* В гостевом режиме в хранилище Zustand внедряется локальный пользователь-заглушка (`id: "local_guest"`).
* Функции синхронизации явно проверяют наличие JWT токена. Если токен отсутствует (гостевой режим), сетевые запросы блокируются, при этом локальная база данных продолжает работать в штатном режиме.

### 3. Модели данных
* `Goal`: Стратегические цели верхнего уровня.
* `Stage`: Подкатегории или этапы в рамках цели.
* `Task`: Гранулярные задачи. Поддерживают повторяющиеся паттерны (`cron`), дедлайны и связи с целями/этапами.
* `HabitExecution`: Журнал выполнения повторяющихся задач (стрики).
* `Material`: Записи базы знаний (заметки, ссылки, видео).
* `GoalMember` / `Friend`: Контроль доступа и сетевые связи для совместной работы («Синдикат»).

## Структура проекта
```text
app/src/
├── app/                  # Файловая маршрутизация Expo Router
│   ├── (auth)/           # Экраны аутентификации (Логин, Регистрация)
│   ├── (tabs)/           # Основные вкладки (Inbox, Goals, Knowledge)
│   ├── (profile)/        # Профиль и управление списком друзей
│   ├── goal/             # Создание и детальный просмотр целей
│   └── focus/            # Модуль таймера фокуса
├── components/           # Переиспользуемые UI-компоненты
├── database/             # Конфигурация WatermelonDB
│   ├── models/           # Схемы БД и классы моделей
│   ├── index.ts          # Инициализация БД
│   └── sync.ts           # Логика Push/Pull синхронизации
├── hooks/                # Кастомные React-хуки (например, useAutoSync)
└── store/                # Хранилища Zustand (authStore, themeStore и т.д.)
