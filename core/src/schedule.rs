//! Формат расписания (DOC-04 §2) и его проверка: `validate_schedule`.

use serde_json::{Map, Value};

use crate::EngineError;
use crate::calendar::Day;

/// Расписание привычки. Дни недели хранятся отсортированными, без повторов.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Schedule {
    /// Каждый день; период — день.
    Daily,
    /// Выбранные дни недели ISO (1 — понедельник); период — день.
    Weekdays { days: Vec<u8> },
    /// N раз в неделю, N от 1 до 6; период — неделя (R-SCH-2).
    WeeklyCount { count: u8 },
}

pub const MAX_WEEKLY_COUNT: u8 = 6;

fn invalid(reason: &'static str) -> EngineError {
    EngineError::InvalidSchedule { reason }
}

fn only_keys(obj: &Map<String, Value>, allowed: &[&str]) -> Result<(), EngineError> {
    if obj.keys().all(|k| allowed.contains(&k.as_str())) {
        Ok(())
    } else {
        Err(invalid("unexpected field"))
    }
}

fn small_int(value: Option<&Value>, reason: &'static str) -> Result<u8, EngineError> {
    value
        .and_then(Value::as_u64)
        .and_then(|n| u8::try_from(n).ok())
        .ok_or_else(|| invalid(reason))
}

impl Schedule {
    /// Разбирает и проверяет JSON из `habit_schedules.schedule`.
    pub fn parse(json: &str) -> Result<Self, EngineError> {
        let value: Value = serde_json::from_str(json).map_err(|_| invalid("not JSON"))?;
        let obj = value.as_object().ok_or_else(|| invalid("not an object"))?;
        let kind = obj
            .get("kind")
            .and_then(Value::as_str)
            .ok_or_else(|| invalid("kind is missing"))?;
        match kind {
            "daily" => {
                only_keys(obj, &["kind"])?;
                Ok(Self::Daily)
            }
            "weekdays" => {
                only_keys(obj, &["kind", "days"])?;
                let raw = obj
                    .get("days")
                    .and_then(Value::as_array)
                    .ok_or_else(|| invalid("days must be an array"))?;
                let mut days = raw
                    .iter()
                    .map(|v| small_int(Some(v), "days must be 1..=7"))
                    .collect::<Result<Vec<_>, _>>()?;
                if days.iter().any(|d| !(1..=7).contains(d)) {
                    return Err(invalid("days must be 1..=7"));
                }
                days.sort_unstable();
                let before = days.len();
                days.dedup();
                if days.len() != before {
                    return Err(invalid("days must not repeat"));
                }
                if days.is_empty() {
                    return Err(invalid("days must not be empty"));
                }
                Ok(Self::Weekdays { days })
            }
            "weekly_count" => {
                only_keys(obj, &["kind", "count"])?;
                let count = small_int(obj.get("count"), "count must be 1..=6")?;
                if !(1..=MAX_WEEKLY_COUNT).contains(&count) {
                    return Err(invalid("count must be 1..=6"));
                }
                Ok(Self::WeeklyCount { count })
            }
            _ => Err(invalid("unknown kind")),
        }
    }

    /// Каноническая запись: так расписание и хранится в БД.
    pub fn to_json(&self) -> String {
        match self {
            Self::Daily => r#"{"kind":"daily"}"#.to_owned(),
            Self::Weekdays { days } => {
                let list = days.iter().map(u8::to_string).collect::<Vec<_>>().join(",");
                format!(r#"{{"kind":"weekdays","days":[{list}]}}"#)
            }
            Self::WeeklyCount { count } => format!(r#"{{"kind":"weekly_count","count":{count}}}"#),
        }
    }

    pub(crate) fn is_weekly(&self) -> bool {
        matches!(self, Self::WeeklyCount { .. })
    }

    /// День — период этого расписания (для дневных расписаний).
    pub(crate) fn has_day(&self, day: Day) -> bool {
        match self {
            Self::Daily => true,
            Self::Weekdays { days } => days.contains(&day.iso_weekday()),
            Self::WeeklyCount { .. } => false,
        }
    }
}

/// Проверяет расписание и возвращает его каноническую запись (FR-HAB-03).
/// Невалидное расписание не сохраняется (DOC-04 §2).
pub fn validate_schedule(json: &str) -> Result<String, EngineError> {
    Ok(Schedule::parse(json)?.to_json())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn canonical_form() {
        assert_eq!(
            validate_schedule(r#"{ "days": [5, 1, 3], "kind": "weekdays" }"#).unwrap(),
            r#"{"kind":"weekdays","days":[1,3,5]}"#
        );
        assert_eq!(
            validate_schedule(r#"{"kind":"daily"}"#).unwrap(),
            r#"{"kind":"daily"}"#
        );
        assert_eq!(
            validate_schedule(r#"{"kind":"weekly_count","count":3}"#).unwrap(),
            r#"{"kind":"weekly_count","count":3}"#
        );
    }

    #[test]
    fn rejects_invalid() {
        for bad in [
            "",
            "null",
            "[]",
            r#"{"kind":"cron","expr":"* * *"}"#,
            r#"{"kind":"daily","days":[1]}"#,
            r#"{"kind":"weekdays","days":[]}"#,
            r#"{"kind":"weekdays","days":[0]}"#,
            r#"{"kind":"weekdays","days":[8]}"#,
            r#"{"kind":"weekdays","days":[1,1]}"#,
            r#"{"kind":"weekdays","days":[1.5]}"#,
            r#"{"kind":"weekdays","days":"1,2"}"#,
            r#"{"kind":"weekly_count","count":0}"#,
            r#"{"kind":"weekly_count","count":7}"#,
            r#"{"kind":"weekly_count","count":-1}"#,
            r#"{"kind":"weekly_count"}"#,
        ] {
            let err = validate_schedule(bad).unwrap_err();
            assert_eq!(err.code(), "invalid_schedule", "{bad:?}");
        }
    }
}
