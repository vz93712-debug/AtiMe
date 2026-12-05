//! Тонкий слой UniFFI над `atime-core`. Логики здесь нет: только перевод
//! типов, чтобы сам движок не зависел от FFI (ADR-004).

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

impl From<atime_core::EngineError> for EngineFfiError {
    fn from(err: atime_core::EngineError) -> Self {
        Self::Engine {
            code: err.code().to_owned(),
            message: err.to_string(),
        }
    }
}

/// Версия контракта движка, см. `atime_core::ENGINE_API_VERSION`.
#[uniffi::export]
pub fn engine_api_version() -> u32 {
    atime_core::ENGINE_API_VERSION
}

/// Локальный день момента (R-TIME-2), см. `atime_core::local_date`.
#[uniffi::export]
pub fn local_date(
    moment_ms: i64,
    timezone: String,
    day_start: String,
) -> Result<String, EngineFfiError> {
    Ok(atime_core::local_date(moment_ms, &timezone, &day_start)?)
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
}
