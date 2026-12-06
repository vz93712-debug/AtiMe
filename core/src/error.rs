use std::fmt;

/// Ошибка движка. У каждого варианта стабильный код: по нему клиент
/// выбирает текст из словаря, а сервер — HTTP-ответ (RFC 9457).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum EngineError {
    /// Пояс не найден во вшитой базе IANA.
    InvalidTimezone { timezone: String },
    /// Граница дня не в формате `HH:MM` от `00:00` до `23:59`.
    InvalidDayStart { day_start: String },
    /// Момент вне диапазона, который поддерживает календарь.
    MomentOutOfRange { moment_ms: i64 },
    /// Дата не в формате `YYYY-MM-DD` или не существует (R-TIME-1).
    InvalidDate { field: &'static str, value: String },
    /// Расписание не подходит под формат DOC-04 §2.
    InvalidSchedule { reason: &'static str },
    /// Данные привычки противоречивы: нет расписания, пауза кончается
    /// раньше начала и т. п.
    InvalidHabit { reason: &'static str },
}

impl EngineError {
    /// Код ошибки для словаря интерфейса и API.
    pub fn code(&self) -> &'static str {
        match self {
            Self::InvalidTimezone { .. } => "invalid_timezone",
            Self::InvalidDayStart { .. } => "invalid_day_start",
            Self::MomentOutOfRange { .. } => "moment_out_of_range",
            Self::InvalidDate { .. } => "invalid_date",
            Self::InvalidSchedule { .. } => "invalid_schedule",
            Self::InvalidHabit { .. } => "invalid_habit",
        }
    }
}

impl fmt::Display for EngineError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidTimezone { timezone } => write!(f, "unknown IANA timezone: {timezone:?}"),
            Self::InvalidDayStart { day_start } => {
                write!(
                    f,
                    "day_start must be HH:MM in 00:00..=23:59, got {day_start:?}"
                )
            }
            Self::MomentOutOfRange { moment_ms } => {
                write!(f, "moment {moment_ms} ms is out of supported range")
            }
            Self::InvalidDate { field, value } => {
                write!(
                    f,
                    "{field} must be YYYY-MM-DD in 0001..=9999, got {value:?}"
                )
            }
            Self::InvalidSchedule { reason } => write!(f, "invalid schedule: {reason}"),
            Self::InvalidHabit { reason } => write!(f, "invalid habit: {reason}"),
        }
    }
}

impl std::error::Error for EngineError {}
