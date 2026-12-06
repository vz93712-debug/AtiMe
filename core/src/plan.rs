//! План на день, инбокс и окна дат для экранов: FR-TOD-01, R-INB-1,
//! FR-HAB-06, FR-REV-01.

use std::cmp::Ordering;

use crate::EngineError;
use crate::calendar::Day;
use crate::habit::{HabitInput, Prepared};
use crate::status::{HabitStatus, status_of};

/// Часть дня (DOC-04 §1). Порядок вариантов — порядок на экране «Сегодня».
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum DayPart {
    Morning,
    Afternoon,
    Evening,
    Anytime,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TaskStatus {
    Open,
    Done,
    Cancelled,
}

/// Привычка для плана: её место на экране и данные для правил.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlanHabit {
    pub id: String,
    pub day_part: DayPart,
    pub position: i64,
    pub habit: HabitInput,
}

/// Задача для плана и инбокса.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlanTask {
    pub id: String,
    pub status: TaskStatus,
    pub planned_date: Option<String>,
    pub day_part: Option<DayPart>,
    pub position: i64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlannedHabit {
    pub id: String,
    pub day_part: DayPart,
    pub status: HabitStatus,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlannedTask {
    pub id: String,
    /// Задача без части дня попадает в «В любое время».
    pub day_part: DayPart,
    pub done: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct TodayPlan {
    pub habits: Vec<PlannedHabit>,
    pub tasks: Vec<PlannedTask>,
}

fn by_place(a: (DayPart, i64, &str), b: (DayPart, i64, &str)) -> Ordering {
    a.cmp(&b)
}

/// Экран «Сегодня» (FR-TOD-01): привычки, назначенные на `today`, и задачи,
/// запланированные на `today`, по частям дня и позициям.
///
/// Привычка с отметкой за сегодня остаётся в плане, даже если правило
/// больше её не назначает: иначе отметку нельзя было бы снять.
pub fn today_plan(
    habits: &[PlanHabit],
    tasks: &[PlanTask],
    today: &str,
) -> Result<TodayPlan, EngineError> {
    let day = Day::parse("today", today)?;

    let mut planned = Vec::new();
    for h in habits {
        let prepared = Prepared::new(&h.habit)?;
        if prepared.archived {
            continue;
        }
        let status = status_of(&prepared, day);
        if status.due_today || status.today_check.is_some() {
            planned.push((
                h.position,
                PlannedHabit {
                    id: h.id.clone(),
                    day_part: h.day_part,
                    status,
                },
            ));
        }
    }
    planned
        .sort_by(|(pa, a), (pb, b)| by_place((a.day_part, *pa, &a.id), (b.day_part, *pb, &b.id)));

    let mut planned_tasks = Vec::new();
    for t in tasks {
        let Some(date) = &t.planned_date else {
            continue;
        };
        if Day::parse("planned_date", date)? != day || t.status == TaskStatus::Cancelled {
            continue;
        }
        planned_tasks.push((
            t.position,
            PlannedTask {
                id: t.id.clone(),
                day_part: t.day_part.unwrap_or(DayPart::Anytime),
                done: t.status == TaskStatus::Done,
            },
        ));
    }
    planned_tasks
        .sort_by(|(pa, a), (pb, b)| by_place((a.day_part, *pa, &a.id), (b.day_part, *pb, &b.id)));

    Ok(TodayPlan {
        habits: planned.into_iter().map(|(_, h)| h).collect(),
        tasks: planned_tasks.into_iter().map(|(_, t)| t).collect(),
    })
}

/// Инбокс (R-INB-1): открытые задачи без даты или с датой раньше `today`.
/// Сначала просроченные по дате, затем без даты; внутри — по позиции.
pub fn inbox(tasks: &[PlanTask], today: &str) -> Result<Vec<String>, EngineError> {
    let today = Day::parse("today", today)?;
    let mut picked: Vec<(Option<Day>, i64, &str)> = Vec::new();
    for t in tasks {
        if t.status != TaskStatus::Open {
            continue;
        }
        let planned = t
            .planned_date
            .as_deref()
            .map(|d| Day::parse("planned_date", d))
            .transpose()?;
        if planned.is_none_or(|d| d < today) {
            picked.push((planned, t.position, &t.id));
        }
    }
    // None после любой даты: просроченные идут первыми.
    picked.sort_by(|a, b| match (a.0, b.0) {
        (Some(x), Some(y)) => (x, a.1, a.2).cmp(&(y, b.1, b.2)),
        (Some(_), None) => Ordering::Less,
        (None, Some(_)) => Ordering::Greater,
        (None, None) => (a.1, a.2).cmp(&(b.1, b.2)),
    });
    Ok(picked.into_iter().map(|(_, _, id)| id.to_owned()).collect())
}

/// Можно ли отметить привычку за `date` (FR-HAB-06): сегодня или вчера.
pub fn can_check(date: &str, today: &str) -> Result<bool, EngineError> {
    let date = Day::parse("date", date)?;
    let today = Day::parse("today", today)?;
    Ok(date == today || date == today.prev())
}

/// Неделя, обзор которой доступен в `today` (FR-REV-01): с воскресенья
/// до вторника. Возвращает её понедельник или `None` в остальные дни.
pub fn review_week(today: &str) -> Result<Option<String>, EngineError> {
    let today = Day::parse("today", today)?;
    let week = match today.iso_weekday() {
        7 => Some(today.week_start()),
        1 | 2 => Some(today.week_start().add(-7)),
        _ => None,
    };
    Ok(week.map(|d| d.to_string()))
}
