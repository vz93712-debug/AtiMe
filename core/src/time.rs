//! Правила времени R-TIME-1…3 (DOC-04 §3).

use jiff::civil::Time;
use jiff::tz::TimeZone;
use jiff::{Timestamp, ToSpan};

use crate::EngineError;

/// Граница дня `HH:MM`. Разбирается строго: две цифры, двоеточие, две цифры.
fn parse_day_start(day_start: &str) -> Result<Time, EngineError> {
    let err = || EngineError::InvalidDayStart {
        day_start: day_start.to_owned(),
    };
    let bytes = day_start.as_bytes();
    if bytes.len() != 5 || bytes[2] != b':' {
        return Err(err());
    }
    let two_digits = |hi: u8, lo: u8| -> Option<i8> {
        if hi.is_ascii_digit() && lo.is_ascii_digit() {
            // Две десятичные цифры дают 0..=99 и помещаются в i8.
            i8::try_from((hi - b'0') * 10 + (lo - b'0')).ok()
        } else {
            None
        }
    };
    let hour = two_digits(bytes[0], bytes[1]).ok_or_else(err)?;
    let minute = two_digits(bytes[3], bytes[4]).ok_or_else(err)?;
    Time::new(hour, minute, 0, 0).map_err(|_| err())
}

/// Локальный день момента (R-TIME-2).
///
/// Дата берётся по настенным часам в поясе `timezone`, сдвинутым назад на
/// `day_start`: при границе `04:00` отметка в 01:30 субботы засчитывается
/// в пятницу. Сдвиг считается по настенному времени, а не по физическим
/// часам, поэтому переход на летнее время не двигает границу дня.
///
/// * `moment_ms` — миллисекунды UTC (R-TIME-1).
/// * `timezone` — имя IANA, например `Europe/Moscow`.
/// * `day_start` — `HH:MM`, по умолчанию в настройках `04:00`.
///
/// Возвращает дату `YYYY-MM-DD`.
pub fn local_date(moment_ms: i64, timezone: &str, day_start: &str) -> Result<String, EngineError> {
    let start = parse_day_start(day_start)?;
    let tz = TimeZone::get(timezone).map_err(|_| EngineError::InvalidTimezone {
        timezone: timezone.to_owned(),
    })?;
    let out_of_range = || EngineError::MomentOutOfRange { moment_ms };
    let moment = Timestamp::from_millisecond(moment_ms).map_err(|_| out_of_range())?;
    let wall = tz.to_datetime(moment);
    let shifted = wall
        .checked_sub(
            i64::from(start.hour())
                .hours()
                .minutes(i64::from(start.minute())),
        )
        .map_err(|_| out_of_range())?;
    Ok(shifted.date().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn day_start_accepts_boundaries() {
        assert!(parse_day_start("00:00").is_ok());
        assert!(parse_day_start("23:59").is_ok());
    }

    #[test]
    fn day_start_rejects_garbage() {
        for bad in [
            "24:00", "4:00", "04:60", "0400", "04:0a", "", "04:00 ", "-1:00",
        ] {
            assert_eq!(
                parse_day_start(bad),
                Err(EngineError::InvalidDayStart {
                    day_start: bad.to_owned()
                }),
                "{bad:?}"
            );
        }
    }
}
