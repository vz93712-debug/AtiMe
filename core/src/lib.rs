//! `atime-core` — движок правил Atime (ADR-004, DOC-05).
//!
//! Библиотека без доступа к БД, сети и часам: текущее время и записи
//! приходят аргументами. Здесь живут все правила DOC-04 §3: время
//! (R-TIME), расписания (R-SCH), стрики и состояния (R-STR), голоса
//! (R-VOT), инбокс (R-INB) и конфликты отметок (R-CHK).

mod calendar;
mod error;
mod habit;
mod plan;
mod schedule;
mod status;
mod time;
mod votes;

pub use calendar::{add_days, week_start};
pub use error::EngineError;
pub use habit::{CheckEntry, CheckKind, HabitInput, PauseEntry, ScheduleEntry};
pub use plan::{
    DayPart, PlanHabit, PlanTask, PlannedHabit, PlannedTask, TaskStatus, TodayPlan, can_check,
    inbox, review_week, today_plan,
};
pub use schedule::{MAX_WEEKLY_COUNT, Schedule, validate_schedule};
pub use status::{HabitState, HabitStatus, WeekProgress, habit_status};
pub use time::local_date;
pub use votes::{CheckRecord, IdentityVotes, VoteHabit, resolve_checks, week_votes};

/// Версия контракта движка. Фасад `HabitEngine` на клиенте и привязка
/// в Django сверяют её, чтобы не смешать разные версии правил.
/// Растёт при любом изменении сигнатур или поведения публичных функций.
pub const ENGINE_API_VERSION: u32 = 2;
