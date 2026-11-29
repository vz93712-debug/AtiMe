//! Свойства local_date, которые должны держаться для любых входов.

use atime_core::local_date;
use proptest::prelude::*;

const ZONES: &[&str] = &[
    "UTC",
    "Europe/Moscow",
    "Europe/Berlin",
    "America/New_York",
    "Asia/Kathmandu",
    "Pacific/Kiritimati",
    "Australia/Lord_Howe",
];

// 1900-01-01 … 2200-01-01 в миллисекундах UTC
const MIN_MS: i64 = -2_208_988_800_000;
const MAX_MS: i64 = 7_258_118_400_000;

fn day_start() -> impl Strategy<Value = String> {
    (0u8..24, 0u8..60).prop_map(|(h, m)| format!("{h:02}:{m:02}"))
}

proptest! {
    /// Время идёт вперёд — локальный день не идёт назад, даже на переводе
    /// часов (иначе отметка после полуночи могла бы уйти в прошлый день).
    #[test]
    fn local_date_never_goes_back(
        zone in prop::sample::select(ZONES),
        start in day_start(),
        moment in MIN_MS..MAX_MS,
        step in 0i64..(3 * 3_600_000),
    ) {
        let earlier = local_date(moment, zone, &start).unwrap();
        let later = local_date(moment + step, zone, &start).unwrap();
        prop_assert!(earlier <= later, "{zone} {start}: {earlier} > {later}");
    }

    /// Результат всегда в формате YYYY-MM-DD (R-TIME-1).
    #[test]
    fn local_date_is_iso_date(
        zone in prop::sample::select(ZONES),
        start in day_start(),
        moment in MIN_MS..MAX_MS,
    ) {
        let date = local_date(moment, zone, &start).unwrap();
        prop_assert_eq!(date.len(), 10);
        prop_assert!(date.as_bytes()[4] == b'-' && date.as_bytes()[7] == b'-');
    }
}
