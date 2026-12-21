# AtiMe

> Идёт перезапуск проекта (Atime v2). Состояние после IT-Планеты сохранено тегом `v0-it-planeta`,
> код v1 удалён в шаге R5. Экраны v2 появятся в срезах R8.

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

При первом запуске, пока не создано ни одной привычки, приложение ведёт через
онбординг: идентичность (`/onboarding/identity`), первая привычка по формуле
«После… я…» (`/onboarding/habit`) и вопрос о напоминаниях
(`/onboarding/reminders`, отказ не мешает). Дальше оно открывается на экране
«Сегодня» (`/today`). Чтобы пройти онбординг заново на эмуляторе, очистите данные
приложения: `adb shell pm clear com.pofigizttt.atime`.

Внизу три вкладки (`app/(tabs)`): «Сегодня» (`/today`), «Привычки» (`/habits`) и
«Инбокс» (`/inbox`, на значке число задач). Кнопка «+» в шапке «Сегодня» и
«Привычек» открывает редактор новой привычки (`/habit/edit`), карточка на вкладке
«Привычки» — правку (`/habit/edit?id=<id>`). Инбокс — выборка движка (R-INB-1):
открытые задачи без даты и просроченные. Тап по задаче в инбоксе или удержание
задачи на «Сегодня» открывает лист задачи (`/task/<id>`, прозрачная модалка): день
и часть дня в два касания, выполнить, отменить, вернуть в инбокс или удалить с
«Отменить» в тосте. Служебные экраны: `atime://dev/engine` (движок), `atime://dev/db`
(схема БД, «Добавить пример данных», ссылки на редактор) и `atime://dev/ui`
(витрина компонентов). Все данные хранятся на устройстве, сервер появится на этапе M2.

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
# а сам cargo лежит в каталоге rustup, поэтому в PATH добавляем оба.
export PATH="$HOME/.cargo/bin:$(brew --prefix rustup 2>/dev/null)/bin:$PATH"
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

## Правила движка (R7)

Все правила DOC-04 §3 считает `atime-core`, приложение получает их только через
`HabitEngine` в `app/src/core/engine.ts`. Фасад переводит доменные строки
(`"full"`, `"morning"`) и `null` в типы привязок и обратно (`engine-convert.ts`),
своей логики в нём нет.

| Функция | Правило |
| --- | --- |
| `validateSchedule` | Формат `schedule` из DOC-04 §2, возвращает каноничную форму |
| `habitStatus` | R-SCH-1…3, R-STR-1…4: состояние, стрик, лучший стрик, назначена ли сегодня |
| `todayPlan`, `inbox` | Экран «Сегодня» и R-INB-1, уже отсортированные |
| `weekVotes` | R-VOT-1, нули для идентичностей без отметок |
| `resolveChecks` | R-CHK-1: какие дубли удалить после синхронизации |
| `canCheck`, `reviewWeek` | FR-HAB-06 (сегодня или вчера), FR-REV-01 (с воскресенья по вторник) |
| `weekStart`, `addDays` | Даты без `Date` в приложении (FE-4) |

Что DOC-04 не оговаривает и как решено в движке:

- Неделя `weekly_count`, которую частично закрыла пауза, начало привычки или смена
  расписания, может быть выполнена, но не считается пропуском.
- Состояние (R-STR-3) смотрит только на завершённые периоды. Отмеченный сегодня
  период уже входит в стрик, но состояние меняет, только когда день пройдёт.
- `weekly_count` видна сегодня, пока отметок до сегодняшнего дня меньше `count`:
  отметка, поставленная сегодня, не прячет привычку до завтра, и её можно снять.
- Отметки в дни, когда привычка не назначена или на паузе, на стрик не влияют,
  но голосами считаются (R-VOT-1 считает все отметки).
- Две записи расписания с одной `from_date` — ошибка `invalid_habit`.

Векторы лежат в `core/tests/vectors/*.json`, ожидания в них записаны руками по тексту
DOC-04 (`gen_rules.py` только разворачивает диапазоны дат). Свойства вроде «порядок
отметок не влияет на результат» проверяет `core/tests/rule_properties.rs`. Замер
по ADR-004: `cargo run --release --example bench_plan` (1000 привычек, год отметок).

## Контракт API

```bash
cd contracts && npx @redocly/cli lint openapi.yaml
```

## Устройство клиента

Слои импортируют только сверху вниз (FE-1, проверяет ESLint):

```text
app/src/
  app/          маршруты expo-router, тонкие (≤ 80 строк)
  features/     сценарии и экраны: today («Сегодня»), habits (редактор и вкладка
                «Привычки»), tasks (инбокс и лист задачи), onboarding (первый
                запуск) и dev-экраны
  entities/     модели WatermelonDB и репозитории: identity, habit, check, task, review, settings
  core/         фасад движка, схема и миграции БД (core/db), UUIDv7, часы
  shared/       тема (theme/), компоненты (ui/), строки (i18n/ru.ts и ru-*.ts), хуки (lib/)
```

Локальная БД — WatermelonDB, схема версии 1 из DOC-04: `identities`, `habits`,
`habit_schedules` (история расписаний, R-SCH-3), `habit_pauses`, `habit_checks`,
`tasks`, `weekly_reviews`, `settings`. Файл базы `atime_v2`, база v1 на устройстве
не трогается. id — UUIDv7, моменты — миллисекунды UTC, даты — строки `YYYY-MM-DD`.
Записи не удаляются физически: удаление ставит `deleted_at` (R-DEL-1).

Писать в БД можно только через репозитории `entities/*/repo.ts`: одна операция —
одна транзакция (FE-5). Репозиторий проверяет длины и форматы полей, а правила
расписаний, стриков и дат считает движок. Тесты репозиториев идут на LokiJS в памяти
(`entities/database/testDb.ts`).

Новая версия схемы: поднять `SCHEMA_VERSION` в `core/db/schema.ts` и добавить шаг в
`core/db/migrations.ts`.

### Тема и компоненты

Цвета живут только в `shared/theme/palette.ts` (FE-7): ESLint запрещает `#RRGGBB`,
`rgb()` и именованные цвета в остальном коде. Компонент берёт тему через `useTheme()`
или `makeStyles((t) => ({ ... }))`. Тёмная тема продолжает тёмную тему v1, светлая
собрана заново. Тест `shared/theme/__tests__/contrast.test.ts` проверяет каждую пару
из `CONTRAST_RULES` в обеих темах: текст не ниже 4.5:1, контуры не ниже 3:1 (NFR-08).
Новый цвет добавляется в обе палитры вместе с правилом контраста.

Тема следует за системой; выбор из настроек подключится в срезе «Настройки» через
`<ThemeProvider preference>`. Базовые компоненты в `shared/ui`: `Screen`, `AppText`,
`Button`, `Card`, `EmptyState`, `Toast`. Тост показывается вызовом `showToast()`;
с действием «Отменить» он живёт 5 секунд (FR-TSK-04). Все компоненты в обеих темах
видны на dev-экране `atime://dev/ui`.

Строки интерфейса берутся только из `shared/i18n/ru.ts` (FE-6). Тест словаря
проверяет, что в строках продукта нет латиницы (NFR-12); исключение — ветка `dev`
со служебными экранами. Числа подставляются через `format("Серия: {n}", { n })`.

### Как экран получает данные

Экран читает БД реактивными запросами WatermelonDB через `useObservable` из
`shared/lib` (FE-8): запись в БД сама перерисовывает экран, стора с копией данных
нет. Запрос подписывается через `observeWithColumns`, иначе WatermelonDB сообщает
только о появлении и исчезновении строк, но не о смене полей (например, вида
отметки). Строки сразу превращаются в простые снимки, из них собирается вход
движка, а порядок и состав экрана возвращает `HabitEngine` (пример —
`features/today/model`).

Запись идёт только через репозитории `entities/*/repo.ts`, одно действие
пользователя — одна транзакция (FE-5). Расписание привычки перед записью
проверяет движок (`validate_schedule`), в БД попадает его каноническая форма;
новое расписание действует с сегодняшнего дня и не меняет прошлые (R-SCH-3).
В Jest нативного движка нет: `jest.setup-engine.js` подставляет сгенерированные
привязки, а тесты, которым нужен движок, мокают его функции сами.
