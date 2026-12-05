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
}

impl EngineError {
    /// Код ошибки для словаря интерфейса и API.
    pub fn code(&self) -> &'static str {
        match self {
            Self::InvalidTimezone { .. } => "invalid_timezone",
            Self::InvalidDayStart { .. } => "invalid_day_start",
            Self::MomentOutOfRange { .. } => "moment_out_of_range",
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
        }
    }
}

impl std::error::Error for EngineError {}
