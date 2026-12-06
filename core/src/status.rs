//! Периоды, стрик и состояние привычки: R-SCH-1…3, R-STR-1…4 (DOC-04 §3).

use crate::EngineError;
use crate::calendar::Day;
use crate::habit::{CheckKind, HabitInput, Prepared};
use crate::schedule::Schedule;

/// Состояние привычки (R-STR-3).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HabitState {
    /// Завершённых периодов ещё нет.
    New,
    /// Последний завершённый период выполнен.
    Active,
    /// Последний пропущен, предпоследний выполнен или его нет.
    Recovery,
    /// Два последних завершённых периода пропущены.
    Broken,
    /// Сегодня внутри паузы.
    Paused,
}

/// Прогресс недели для `weekly_count` (R-SCH-2).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct WeekProgress {
    pub done: u32,
    pub target: u32,
}

/// Всё, что экраны показывают о привычке на сегодня.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HabitStatus {
    pub state: HabitState,
    /// R-STR-2: выполненные периоды серии, текущий — если уже выполнен.
    pub streak: u32,
    /// R-STR-4: максимум стрика за всю историю.
    pub best_streak: u32,
    /// Назначена ли привычка на сегодня (R-SCH-1, R-SCH-2).
    pub due_today: bool,
    pub today_check: Option<CheckKind>,
    /// Только для недельного расписания, действующего сегодня.
    pub week_progress: Option<WeekProgress>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Outcome {
    Done,
    Missed,
}

/// Период, который учитывается в стрике: завершённый или текущий выполненный.
#[derive(Debug, Clone, Copy)]
struct Period {
    outcome: Outcome,
    current: bool,
}

/// Недельный период `weekly_count`, который ещё собирается по дням.
struct WeekBucket {
    monday: Day,
    target: u32,
    active_days: u32,
    checks: u32,
}

impl WeekBucket {
    /// R-STR-1 для недели. Неделя, урезанная паузой, началом привычки или
    /// сменой расписания, может быть выполнена, но не может быть пропущена:
    /// пауза не считается пропуском (FR-HAB-04).
    fn close(self, today: Day) -> Option<Period> {
        let current = self.monday.week_start() == today.week_start();
        if self.checks >= self.target {
            Some(Period {
                outcome: Outcome::Done,
                current,
            })
        } else if current || self.active_days < 7 {
            None
        } else {
            Some(Period {
                outcome: Outcome::Missed,
                current: false,
            })
        }
    }
}

/// Все учитываемые периоды от `start_date` до сегодня по порядку.
fn periods(habit: &Prepared, today: Day) -> Vec<Period> {
    let mut out = Vec::new();
    let mut bucket: Option<WeekBucket> = None;
    let mut day = habit.start;
    while day <= today {
        let schedule = habit.schedule_at(day);
        let in_week = schedule.is_weekly() && !habit.is_paused(day);
        // Неделя закрывается в понедельник, на смене расписания или паузе.
        if let Some(b) = bucket.take_if(|b| !in_week || b.monday != day.week_start()) {
            out.extend(b.close(today));
        }
        if habit.is_paused(day) {
            day = day.next();
            continue;
        }
        let checked = habit.check_on(day).is_some();
        match schedule {
            Schedule::WeeklyCount { count } => {
                let b = bucket.get_or_insert_with(|| WeekBucket {
                    monday: day.week_start(),
                    target: u32::from(*count),
                    active_days: 0,
                    checks: 0,
                });
                b.target = u32::from(*count);
                b.active_days += 1;
                b.checks += u32::from(checked);
            }
            s if s.has_day(day) => {
                let current = day == today;
                if checked {
                    out.push(Period {
                        outcome: Outcome::Done,
                        current,
                    });
                } else if !current {
                    out.push(Period {
                        outcome: Outcome::Missed,
                        current: false,
                    });
                }
            }
            _ => {}
        }
        day = day.next();
    }
    if let Some(b) = bucket {
        out.extend(b.close(today));
    }
    out
}

/// R-STR-2: от текущего периода назад; одиночный пропуск серию не рвёт,
/// два подряд рвут.
fn streak(periods: &[Period]) -> u32 {
    let mut streak = 0;
    let mut misses = 0;
    for p in periods.iter().rev() {
        match p.outcome {
            Outcome::Done => {
                streak += 1;
                misses = 0;
            }
            Outcome::Missed => {
                misses += 1;
                if misses == 2 {
                    break;
                }
            }
        }
    }
    streak
}

/// R-STR-4: тот же счёт вперёд по всей истории, максимум серии.
fn best_streak(periods: &[Period]) -> u32 {
    let (mut run, mut misses, mut best) = (0u32, 0u32, 0u32);
    for p in periods {
        match p.outcome {
            Outcome::Done => {
                run += 1;
                misses = 0;
                best = best.max(run);
            }
            Outcome::Missed => {
                misses += 1;
                if misses == 2 {
                    run = 0;
                }
            }
        }
    }
    best
}

/// R-STR-3 по двум последним завершённым периодам.
fn state(habit: &Prepared, periods: &[Period], today: Day) -> HabitState {
    if today >= habit.start && habit.is_paused(today) {
        return HabitState::Paused;
    }
    let mut completed = periods.iter().rev().filter(|p| !p.current);
    match (completed.next(), completed.next()) {
        (None, _) => HabitState::New,
        (Some(last), _) if last.outcome == Outcome::Done => HabitState::Active,
        (Some(_), Some(prev)) if prev.outcome == Outcome::Missed => HabitState::Broken,
        (Some(_), _) => HabitState::Recovery,
    }
}

/// Назначена ли привычка на день `day` (R-SCH-1, R-SCH-2). Недельная
/// привычка видна, пока до этого дня на неделе меньше `count` отметок:
/// сегодняшняя отметка не прячет её с экрана.
pub(crate) fn is_due(habit: &Prepared, day: Day) -> bool {
    if habit.archived || day < habit.start || habit.is_paused(day) {
        return false;
    }
    match habit.schedule_at(day) {
        Schedule::WeeklyCount { count } => {
            let monday = day.week_start().max(habit.start);
            let before = habit.count_checks(monday, day.prev(), |d| {
                !habit.is_paused(d) && habit.schedule_at(d).is_weekly()
            });
            before < u32::from(*count)
        }
        schedule => schedule.has_day(day),
    }
}

fn week_progress(habit: &Prepared, today: Day) -> Option<WeekProgress> {
    match habit.schedule_at(today) {
        Schedule::WeeklyCount { count } => {
            let monday = today.week_start().max(habit.start);
            let done = habit.count_checks(monday, today, |d| {
                !habit.is_paused(d) && habit.schedule_at(d).is_weekly()
            });
            Some(WeekProgress {
                done,
                target: u32::from(*count),
            })
        }
        _ => None,
    }
}

pub(crate) fn status_of(habit: &Prepared, today: Day) -> HabitStatus {
    let periods = periods(habit, today);
    HabitStatus {
        state: state(habit, &periods, today),
        streak: streak(&periods),
        best_streak: best_streak(&periods),
        due_today: is_due(habit, today),
        today_check: habit.check_on(today),
        week_progress: week_progress(habit, today),
    }
}

/// Состояние, стрик и план на сегодня для одной привычки (FR-HAB-07).
///
/// `today` — локальный день из `local_date`. Ничего не хранится: всё
/// вычисляется из расписаний, пауз и отметок (ERR-16).
pub fn habit_status(habit: &HabitInput, today: &str) -> Result<HabitStatus, EngineError> {
    let today = Day::parse("today", today)?;
    Ok(status_of(&Prepared::new(habit)?, today))
}
