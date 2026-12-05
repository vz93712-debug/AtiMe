//! `atime-core` — движок правил Atime (ADR-004, DOC-05).
//!
//! Библиотека без доступа к БД, сети и часам: текущее время и записи
//! приходят аргументами. Здесь живут все правила DOC-04 §3. Сейчас
//! реализовано время (R-TIME, спайк R4); расписания, стрики и голоса
//! (`validate_schedule`, `today_plan`, `habit_status`, `week_votes`,
//! `resolve_checks`) появятся в R7.

mod error;
mod time;

pub use error::EngineError;
pub use time::local_date;

/// Версия контракта движка. Фасад `HabitEngine` на клиенте и привязка
/// в Django сверяют её, чтобы не смешать разные версии правил.
/// Растёт при любом изменении сигнатур или поведения публичных функций.
pub const ENGINE_API_VERSION: u32 = 1;
