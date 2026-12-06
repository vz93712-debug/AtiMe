//! Свойства правил R-SCH и R-STR на случайных историях (NFR-05).

use atime_core::{
    CheckEntry, CheckKind, HabitInput, HabitState, PauseEntry, ScheduleEntry, add_days,
    habit_status, week_start,
};
use proptest::prelude::*;

const BASE: &str = "2026-01-05"; // понедельник
const HORIZON: i32 = 120;

fn day(offset: i32) -> String {
    add_days(BASE, offset).unwrap()
}

fn schedule() -> impl Strategy<Value = String> {
    prop_oneof![
        Just(r#"{"kind":"daily"}"#.to_owned()),
        prop::collection::btree_set(1u8..=7, 1..=7).prop_map(|days| {
            let list: Vec<String> = days.iter().map(u8::to_string).collect();
            format!(r#"{{"kind":"weekdays","days":[{}]}}"#, list.join(","))
        }),
        (1u8..=6).prop_map(|n| format!(r#"{{"kind":"weekly_count","count":{n}}}"#)),
    ]
}

/// Случайная привычка: история расписаний, непересекающиеся паузы, отметки.
fn habit() -> impl Strategy<Value = (HabitInput, i32)> {
    (
        0..30i32,
        prop::collection::btree_map(1..HORIZON, schedule(), 0..3),
        schedule(),
        prop::collection::vec((0..HORIZON, 0..10i32), 0..3),
        prop::collection::btree_set(0..HORIZON, 0..90),
        any::<bool>(),
        0..HORIZON,
    )
        .prop_map(|(start, changes, first, pauses, checked, mini, today)| {
            let mut schedules = vec![ScheduleEntry {
                from_date: day(start),
                schedule: first,
            }];
            schedules.extend(changes.into_iter().map(|(at, s)| ScheduleEntry {
                from_date: day(start + at),
                schedule: s,
            }));
            let mut taken_until = -1;
            let mut pause_list = Vec::new();
            let mut sorted = pauses;
            sorted.sort_unstable();
            for (from, len) in sorted {
                if from > taken_until {
                    pause_list.push(PauseEntry {
                        from_date: day(from),
                        to_date: Some(day(from + len)),
                    });
                    taken_until = from + len;
                }
            }
            let checks = checked
                .into_iter()
                .filter(|d| *d >= start)
                .map(|d| CheckEntry {
                    date: day(d),
                    kind: if mini && d % 3 == 0 {
                        CheckKind::Mini
                    } else {
                        CheckKind::Full
                    },
                })
                .collect();
            (
                HabitInput {
                    start_date: day(start),
                    archived: false,
                    schedules,
                    pauses: pause_list,
                    checks,
                },
                today,
            )
        })
}

proptest! {
    /// Стрик не больше лучшего стрика (R-STR-4) и не больше числа отметок.
    #[test]
    fn streak_bounded((h, today) in habit()) {
        let s = habit_status(&h, &day(today)).unwrap();
        prop_assert!(s.streak <= s.best_streak);
        let checks = u32::try_from(h.checks.len()).unwrap();
        prop_assert!(s.best_streak <= checks);
    }

    /// Порядок записей во входе не влияет на результат.
    #[test]
    fn order_does_not_matter((h, today) in habit()) {
        let mut shuffled = h.clone();
        shuffled.checks.reverse();
        shuffled.schedules.reverse();
        shuffled.pauses.reverse();
        prop_assert_eq!(
            habit_status(&h, &day(today)).unwrap(),
            habit_status(&shuffled, &day(today)).unwrap()
        );
    }

    /// Отметка за сегодня не уменьшает стрик и лучший стрик.
    #[test]
    fn checking_today_never_hurts((h, today) in habit()) {
        let before = habit_status(&h, &day(today)).unwrap();
        let mut with = h.clone();
        with.checks.push(CheckEntry { date: day(today), kind: CheckKind::Full });
        let after = habit_status(&with, &day(today)).unwrap();
        prop_assert!(after.streak >= before.streak);
        prop_assert!(after.best_streak >= before.best_streak);
        prop_assert_eq!(after.state, before.state, "состояние зависит только от завершённых периодов");
    }

    /// Пауза на сегодня скрывает привычку и даёт состояние paused.
    #[test]
    fn pause_today_hides((h, today) in habit()) {
        let start = habit_status(&h, &h.start_date).unwrap();
        prop_assert!(start.state == HabitState::New || start.state == HabitState::Paused);
        let mut paused = h.clone();
        paused.pauses.retain(|p| p.to_date.as_deref() < Some(day(today).as_str()));
        paused.pauses.push(PauseEntry { from_date: day(today), to_date: None });
        let s = habit_status(&paused, &day(today)).unwrap();
        if day(today) >= h.start_date {
            prop_assert_eq!(s.state, HabitState::Paused);
        }
        prop_assert!(!s.due_today);
    }

    /// Ежедневная привычка, отмеченная каждый день, — стрик равен числу дней.
    #[test]
    fn perfect_daily_history(start in 0..60i32, len in 0..60i32) {
        let h = HabitInput {
            start_date: day(start),
            archived: false,
            schedules: vec![ScheduleEntry { from_date: day(start), schedule: r#"{"kind":"daily"}"#.into() }],
            pauses: vec![],
            checks: (start..=start + len).map(|d| CheckEntry { date: day(d), kind: CheckKind::Full }).collect(),
        };
        let s = habit_status(&h, &day(start + len)).unwrap();
        let n = u32::try_from(len + 1).unwrap();
        prop_assert_eq!((s.streak, s.best_streak), (n, n));
        let want = if len == 0 { HabitState::New } else { HabitState::Active };
        prop_assert_eq!(s.state, want);
    }

    /// Неделя всегда начинается с понедельника и содержит саму дату.
    #[test]
    fn week_start_is_monday(offset in -40_000..40_000i32) {
        let date = day(offset);
        let monday = week_start(&date).unwrap();
        prop_assert!(monday <= date);
        prop_assert!(add_days(&monday, 6).unwrap() >= date);
        prop_assert_eq!(week_start(&monday).unwrap(), monday);
    }
}
