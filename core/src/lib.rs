//! `atime-core` — движок правил Atime (ADR-004, DOC-05).
//!
//! Библиотека без доступа к БД, сети и часам: текущее время и записи
//! приходят аргументами. Здесь будут жить все правила DOC-04 §3:
//! `local_date`, `validate_schedule`, `today_plan`, `habit_status`,
//! `week_votes`, `resolve_checks`. Пока это пустой крейт шага R3:
//! он фиксирует место в монорепозитории и проверяется в CI.
//! Первая функция (`local_date`) появится в спайке R4.

/// Версия контракта движка. Фасад `HabitEngine` на клиенте и привязка
/// в Django сверяют её, чтобы не смешать разные версии правил.
pub const ENGINE_API_VERSION: u32 = 0;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn engine_api_version_starts_at_zero() {
        assert_eq!(ENGINE_API_VERSION, 0);
    }
}
