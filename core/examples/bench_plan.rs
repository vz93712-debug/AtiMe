//! Замер NFR-03: план на день для 1000 привычек с историей 365 дней.
//!     cargo run --release -p atime-core --example bench_plan

use std::time::Instant;

use atime_core::{
    CheckEntry, CheckKind, DayPart, HabitInput, PlanHabit, ScheduleEntry, add_days, today_plan,
};

const HABITS: usize = 1000;
const DAYS: i32 = 365;
const TODAY: &str = "2026-12-05";

fn main() {
    let start = add_days(TODAY, -DAYS).unwrap();
    let schedules = [
        r#"{"kind":"daily"}"#,
        r#"{"kind":"weekdays","days":[1,3,5]}"#,
        r#"{"kind":"weekly_count","count":3}"#,
    ];
    let parts = [
        DayPart::Morning,
        DayPart::Afternoon,
        DayPart::Evening,
        DayPart::Anytime,
    ];
    let habits: Vec<PlanHabit> = (0..HABITS)
        .map(|i| PlanHabit {
            id: format!("h{i:04}"),
            day_part: parts[i % parts.len()],
            position: i64::try_from(i).unwrap(),
            habit: HabitInput {
                start_date: start.clone(),
                archived: false,
                schedules: vec![ScheduleEntry {
                    from_date: start.clone(),
                    schedule: schedules[i % schedules.len()].to_owned(),
                }],
                pauses: vec![],
                // Отмечено четыре дня из пяти: есть и пропуски, и длинные серии.
                checks: (0..DAYS)
                    .filter(|d| (d + i32::try_from(i).unwrap()) % 5 != 0)
                    .map(|d| CheckEntry {
                        date: add_days(&start, d).unwrap(),
                        kind: if d % 7 == 0 {
                            CheckKind::Mini
                        } else {
                            CheckKind::Full
                        },
                    })
                    .collect(),
            },
        })
        .collect();
    let checks: usize = habits.iter().map(|h| h.habit.checks.len()).sum();

    let runs = 5;
    let mut best = f64::MAX;
    for _ in 0..runs {
        let t = Instant::now();
        let plan = today_plan(&habits, &[], TODAY).unwrap();
        let ms = t.elapsed().as_secs_f64() * 1000.0;
        best = best.min(ms);
        assert!(!plan.habits.is_empty());
    }
    println!("today_plan: {HABITS} привычек, {checks} отметок, лучший из {runs}: {best:.1} мс");
}
