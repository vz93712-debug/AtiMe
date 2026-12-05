//! Входные данные привычки и их проверка. Движок получает записи такими,
//! какими они лежат в БД (строки дат, JSON расписаний), и сам их разбирает.

use crate::EngineError;
use crate::calendar::Day;
use crate::schedule::Schedule;

/// Вид отметки (DOC-04 §1): полная или двухминутная версия.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum CheckKind {
    Full,
    Mini,
}

/// Запись `habit_schedules`: расписание действует с `from_date` (R-SCH-3).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ScheduleEntry {
    pub from_date: String,
    /// JSON расписания, как в БД.
    pub schedule: String,
}

/// Запись `habit_pauses`: `to_date` — последний день паузы, `None` — пауза идёт.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PauseEntry {
    pub from_date: String,
    pub to_date: Option<String>,
}

/// Запись `habit_checks` (только не удалённые).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CheckEntry {
    pub date: String,
    pub kind: CheckKind,
}

/// Всё, что движку нужно знать о привычке для правил R-SCH и R-STR.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HabitInput {
    pub start_date: String,
    /// `archived_at` не пусто: привычка не назначается (R-SCH-1).
    pub archived: bool,
    pub schedules: Vec<ScheduleEntry>,
    pub pauses: Vec<PauseEntry>,
    pub checks: Vec<CheckEntry>,
}

/// Разобранная привычка: даты — номера дней, списки отсортированы.
pub(crate) struct Prepared {
    pub start: Day,
    pub archived: bool,
    /// По возрастанию `from`, без повторов.
    spans: Vec<(Day, Schedule)>,
    /// Включительные интервалы по возрастанию; открытая пауза идёт до `Day::MAX`.
    pauses: Vec<(Day, Day)>,
    /// По возрастанию даты, одна отметка на день (R-CHK-1: `full` важнее).
    checks: Vec<(Day, CheckKind)>,
}

const OPEN_END: Day = Day(i32::MAX);

impl Prepared {
    pub(crate) fn new(input: &HabitInput) -> Result<Self, EngineError> {
        let start = Day::parse("start_date", &input.start_date)?;

        let mut spans = input
            .schedules
            .iter()
            .map(|e| {
                Ok((
                    Day::parse("from_date", &e.from_date)?,
                    Schedule::parse(&e.schedule)?,
                ))
            })
            .collect::<Result<Vec<_>, EngineError>>()?;
        if spans.is_empty() {
            return Err(EngineError::InvalidHabit {
                reason: "no schedule",
            });
        }
        // from_date уникален в паре с habit_id (DOC-04 §2): повторная смена
        // в тот же день правит запись, а не добавляет новую (R-SCH-3).
        spans.sort_by_key(|(from, _)| *from);
        if spans.windows(2).any(|w| w[0].0 == w[1].0) {
            return Err(EngineError::InvalidHabit {
                reason: "two schedules from one date",
            });
        }

        let mut pauses = input
            .pauses
            .iter()
            .map(|p| {
                let from = Day::parse("from_date", &p.from_date)?;
                let to = match &p.to_date {
                    Some(to) => Day::parse("to_date", to)?,
                    None => OPEN_END,
                };
                if to < from {
                    return Err(EngineError::InvalidHabit {
                        reason: "pause ends before it starts",
                    });
                }
                Ok((from, to))
            })
            .collect::<Result<Vec<_>, EngineError>>()?;
        pauses.sort_unstable();

        let mut checks = input
            .checks
            .iter()
            .map(|c| Ok((Day::parse("date", &c.date)?, c.kind)))
            .collect::<Result<Vec<_>, EngineError>>()?;
        // Full < Mini в порядке enum, поэтому после сортировки первой идёт full.
        checks.sort_unstable();
        checks.dedup_by_key(|(day, _)| *day);

        Ok(Self {
            start,
            archived: input.archived,
            spans,
            pauses,
            checks,
        })
    }

    /// Расписание, действующее в день `day` (R-SCH-3). До первой записи
    /// действует первая: она совпадает с `start_date`.
    pub(crate) fn schedule_at(&self, day: Day) -> &Schedule {
        let idx = self.spans.partition_point(|(from, _)| *from <= day);
        let span = self.spans.get(idx.saturating_sub(1)).or(self.spans.first());
        // spans не пуст: это проверено в new().
        span.map_or(&Schedule::Daily, |(_, schedule)| schedule)
    }

    pub(crate) fn is_paused(&self, day: Day) -> bool {
        let idx = self.pauses.partition_point(|(from, _)| *from <= day);
        self.pauses[..idx].iter().rev().any(|(_, to)| *to >= day)
    }

    pub(crate) fn check_on(&self, day: Day) -> Option<CheckKind> {
        self.checks
            .binary_search_by_key(&day, |(d, _)| *d)
            .ok()
            .and_then(|i| self.checks.get(i))
            .map(|(_, kind)| *kind)
    }

    /// Отметки в дни `[from, to]`, где выполняется `keep`.
    pub(crate) fn count_checks(&self, from: Day, to: Day, keep: impl Fn(Day) -> bool) -> u32 {
        if from > to {
            return 0;
        }
        let lo = self.checks.partition_point(|(d, _)| *d < from);
        let hi = self.checks.partition_point(|(d, _)| *d <= to);
        let n = self.checks[lo..hi].iter().filter(|(d, _)| keep(*d)).count();
        u32::try_from(n).unwrap_or(u32::MAX)
    }
}
