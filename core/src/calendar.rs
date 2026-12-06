//! Календарные даты `YYYY-MM-DD` (R-TIME-1) без часовых поясов.
//!
//! Внутри дата — номер дня от 1970-01-01. Так перебор дней за год истории
//! стоит одно сложение на день, а не разбор строки (NFR-03).

use std::fmt;

use crate::EngineError;

/// Календарный день: число дней от 1970-01-01 (может быть отрицательным).
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub(crate) struct Day(pub(crate) i32);

const MIN_YEAR: i32 = 1;
const MAX_YEAR: i32 = 9999;

fn is_leap(year: i32) -> bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

fn days_in_month(year: i32, month: u32) -> u32 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        _ if is_leap(year) => 29,
        _ => 28,
    }
}

impl Day {
    /// Алгоритм days_from_civil (Howard Hinnant), пролептический григорианский календарь.
    fn from_ymd(year: i32, month: u32, day: u32) -> Self {
        let y = if month <= 2 { year - 1 } else { year };
        let era = y.div_euclid(400);
        let yoe = y.rem_euclid(400);
        let m = i32::try_from(month).unwrap_or(1);
        let d = i32::try_from(day).unwrap_or(1);
        let mp = (m + 9) % 12;
        let doy = (153 * mp + 2) / 5 + d - 1;
        let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
        Self(era * 146_097 + doe - 719_468)
    }

    /// Обратное преобразование (civil_from_days).
    fn to_ymd(self) -> (i32, u32, u32) {
        let z = self.0 + 719_468;
        let era = z.div_euclid(146_097);
        let doe = z.rem_euclid(146_097);
        let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
        let mp = (5 * doy + 2) / 153;
        let day = doy - (153 * mp + 2) / 5 + 1;
        let month = if mp < 10 { mp + 3 } else { mp - 9 };
        let year = yoe + era * 400 + i32::from(month <= 2);
        (
            year,
            u32::try_from(month).unwrap_or(1),
            u32::try_from(day).unwrap_or(1),
        )
    }

    /// Строгий разбор `YYYY-MM-DD`: ровно десять символов, годы 0001–9999.
    pub(crate) fn parse(field: &'static str, value: &str) -> Result<Self, EngineError> {
        let err = || EngineError::InvalidDate {
            field,
            value: value.to_owned(),
        };
        let b = value.as_bytes();
        if b.len() != 10 || b[4] != b'-' || b[7] != b'-' {
            return Err(err());
        }
        let num = |range: std::ops::Range<usize>| -> Option<u32> {
            b[range].iter().try_fold(0u32, |acc, &c| {
                c.is_ascii_digit().then(|| acc * 10 + u32::from(c - b'0'))
            })
        };
        let year = num(0..4)
            .and_then(|y| i32::try_from(y).ok())
            .ok_or_else(err)?;
        let month = num(5..7).ok_or_else(err)?;
        let day = num(8..10).ok_or_else(err)?;
        if !(MIN_YEAR..=MAX_YEAR).contains(&year)
            || !(1..=12).contains(&month)
            || day == 0
            || day > days_in_month(year, month)
        {
            return Err(err());
        }
        Ok(Self::from_ymd(year, month, day))
    }

    /// ISO-день недели: 1 — понедельник, 7 — воскресенье.
    pub(crate) fn iso_weekday(self) -> u8 {
        // 1970-01-01 — четверг (4).
        u8::try_from((self.0 + 3).rem_euclid(7) + 1).unwrap_or(1)
    }

    /// Понедельник недели этого дня (неделя ISO 8601, DOC-04 §2).
    pub(crate) fn week_start(self) -> Self {
        Self(self.0 - i32::from(self.iso_weekday()) + 1)
    }

    pub(crate) fn add(self, days: i32) -> Self {
        Self(self.0 + days)
    }

    pub(crate) fn prev(self) -> Self {
        self.add(-1)
    }

    pub(crate) fn next(self) -> Self {
        self.add(1)
    }
}

impl fmt::Display for Day {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let (y, m, d) = self.to_ymd();
        write!(f, "{y:04}-{m:02}-{d:02}")
    }
}

/// Понедельник недели, в которую попадает дата `date`.
pub fn week_start(date: &str) -> Result<String, EngineError> {
    Ok(Day::parse("date", date)?.week_start().to_string())
}

/// Дата на `days` дней позже (или раньше при отрицательном `days`).
///
/// Результат вне 0001–9999 считается ошибкой, чтобы строку можно было
/// снова передать в движок.
pub fn add_days(date: &str, days: i32) -> Result<String, EngineError> {
    let out = Day::parse("date", date)?.add(days).to_string();
    Day::parse("date", &out)?;
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn d(s: &str) -> Day {
        Day::parse("date", s).unwrap()
    }

    #[test]
    fn epoch_and_round_trip() {
        assert_eq!(d("1970-01-01"), Day(0));
        for s in [
            "0001-01-01",
            "1600-02-29",
            "2000-02-29",
            "2026-12-05",
            "9999-12-31",
        ] {
            assert_eq!(d(s).to_string(), s);
        }
    }

    #[test]
    fn weekdays_and_weeks() {
        assert_eq!(d("1970-01-01").iso_weekday(), 4);
        assert_eq!(d("2026-12-05").iso_weekday(), 6);
        assert_eq!(d("2026-12-07").iso_weekday(), 1);
        assert_eq!(d("2026-12-06").week_start().to_string(), "2026-11-30");
        assert_eq!(d("2026-11-30").week_start().to_string(), "2026-11-30");
    }

    #[test]
    fn rejects_bad_dates() {
        for bad in [
            "2026-02-29",
            "1900-02-29",
            "2026-13-01",
            "2026-00-10",
            "2026-01-00",
            "2026-1-01",
            "26-01-01",
            "2026/01/01",
            "0000-01-01",
            "2026-01-01 ",
            "",
            "２０２６-01-01",
        ] {
            assert!(Day::parse("date", bad).is_err(), "{bad:?}");
        }
    }

    #[test]
    fn add_days_stays_in_range() {
        assert_eq!(add_days("2026-12-31", 1).unwrap(), "2027-01-01");
        assert_eq!(add_days("2024-03-01", -1).unwrap(), "2024-02-29");
        assert!(add_days("9999-12-31", 1).is_err());
    }
}
