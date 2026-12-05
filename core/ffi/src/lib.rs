//! Тонкий слой UniFFI над `atime-core`. Логики здесь нет: только перевод
//! типов, чтобы сам движок не зависел от FFI (ADR-004).

use atime_core as engine;

mod types;

pub use types::*;

uniffi::setup_scaffolding!();

/// Ошибка движка для JS. `code` совпадает с `EngineError::code()` и
/// с ключами словаря `shared/i18n` на клиенте.
#[derive(Debug, uniffi::Error)]
pub enum EngineFfiError {
    Engine { code: String, message: String },
}

impl std::fmt::Display for EngineFfiError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Engine { code, message } => write!(f, "{code}: {message}"),
        }
    }
}

impl From<engine::EngineError> for EngineFfiError {
    fn from(err: engine::EngineError) -> Self {
        Self::Engine {
            code: err.code().to_owned(),
            message: err.to_string(),
        }
    }
}

type Res<T> = Result<T, EngineFfiError>;

/// Версия контракта движка, см. `atime_core::ENGINE_API_VERSION`.
#[uniffi::export]
pub fn engine_api_version() -> u32 {
    engine::ENGINE_API_VERSION
}

/// Локальный день момента (R-TIME-2), см. `atime_core::local_date`.
#[uniffi::export]
pub fn local_date(moment_ms: i64, timezone: String, day_start: String) -> Res<String> {
    Ok(engine::local_date(moment_ms, &timezone, &day_start)?)
}

/// Проверка расписания и его каноническая запись (FR-HAB-03).
#[uniffi::export]
pub fn validate_schedule(schedule: String) -> Res<String> {
    Ok(engine::validate_schedule(&schedule)?)
}

/// Состояние, стрик и назначение на сегодня (R-SCH, R-STR).
#[uniffi::export]
pub fn habit_status(habit: HabitInput, today: String) -> Res<HabitStatus> {
    Ok(engine::habit_status(&habit.into(), &today)?.into())
}

/// План экрана «Сегодня» (FR-TOD-01).
#[uniffi::export]
pub fn today_plan(habits: Vec<PlanHabit>, tasks: Vec<PlanTask>, today: String) -> Res<TodayPlan> {
    let habits: Vec<engine::PlanHabit> = habits.into_iter().map(Into::into).collect();
    let tasks: Vec<engine::PlanTask> = tasks.into_iter().map(Into::into).collect();
    Ok(engine::today_plan(&habits, &tasks, &today)?.into())
}

/// id задач инбокса по порядку (R-INB-1).
#[uniffi::export]
pub fn inbox(tasks: Vec<PlanTask>, today: String) -> Res<Vec<String>> {
    let tasks: Vec<engine::PlanTask> = tasks.into_iter().map(Into::into).collect();
    Ok(engine::inbox(&tasks, &today)?)
}

/// Голоса идентичностей за неделю (R-VOT-1).
#[uniffi::export]
pub fn week_votes(habits: Vec<VoteHabit>, week_start: String) -> Res<Vec<IdentityVotes>> {
    let habits: Vec<engine::VoteHabit> = habits.into_iter().map(Into::into).collect();
    Ok(engine::week_votes(&habits, &week_start)?
        .into_iter()
        .map(Into::into)
        .collect())
}

/// id отметок, проигравших конфликт (R-CHK-1).
#[uniffi::export]
pub fn resolve_checks(checks: Vec<CheckRecord>) -> Res<Vec<String>> {
    let checks: Vec<engine::CheckRecord> = checks.into_iter().map(Into::into).collect();
    Ok(engine::resolve_checks(&checks)?)
}

/// Понедельник недели даты (ISO 8601).
#[uniffi::export]
pub fn week_start(date: String) -> Res<String> {
    Ok(engine::week_start(&date)?)
}

/// Дата со сдвигом на `days` дней.
#[uniffi::export]
pub fn add_days(date: String, days: i32) -> Res<String> {
    Ok(engine::add_days(&date, days)?)
}

/// Можно ли отметить привычку за дату (FR-HAB-06).
#[uniffi::export]
pub fn can_check(date: String, today: String) -> Res<bool> {
    Ok(engine::can_check(&date, &today)?)
}

/// Неделя, обзор которой доступен сегодня (FR-REV-01).
#[uniffi::export]
pub fn review_week(today: String) -> Res<Option<String>> {
    Ok(engine::review_week(&today)?)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_engine_errors_to_codes() {
        let err = local_date(0, "Nowhere/Land".into(), "04:00".into()).unwrap_err();
        let EngineFfiError::Engine { code, .. } = err;
        assert_eq!(code, "invalid_timezone");
    }

    #[test]
    fn passes_dates_through() {
        assert_eq!(
            local_date(0, "UTC".into(), "00:00".into()).unwrap(),
            "1970-01-01"
        );
    }

    #[test]
    fn habit_status_round_trip() {
        let habit = HabitInput {
            start_date: "2026-12-01".into(),
            archived: false,
            schedules: vec![ScheduleEntry {
                from_date: "2026-12-01".into(),
                schedule: r#"{"kind":"daily"}"#.into(),
            }],
            pauses: vec![],
            checks: vec![CheckEntry {
                date: "2026-12-01".into(),
                kind: CheckKind::Mini,
            }],
        };
        let status = habit_status(habit, "2026-12-02".into()).unwrap();
        assert_eq!(status.state, HabitState::Active);
        assert_eq!((status.streak, status.best_streak), (1, 1));
        assert!(status.due_today);
    }

    #[test]
    fn positions_survive_conversion() {
        let task = PlanTask {
            id: "t".into(),
            status: TaskStatus::Open,
            planned_date: None,
            day_part: Some(DayPart::Evening),
            position: -3,
        };
        assert_eq!(inbox(vec![task], "2026-12-05".into()).unwrap(), vec!["t"]);
    }
}
