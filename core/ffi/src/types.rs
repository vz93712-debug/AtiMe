//! Записи и перечисления для JS. Имена полей в TS — camelCase от этих.

use atime_core as engine;

macro_rules! mirror_enum {
    ($name:ident { $($variant:ident),+ $(,)? }) => {
        #[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
        pub enum $name { $($variant),+ }

        impl From<$name> for engine::$name {
            fn from(v: $name) -> Self {
                match v { $($name::$variant => Self::$variant),+ }
            }
        }

        impl From<engine::$name> for $name {
            fn from(v: engine::$name) -> Self {
                match v { $(engine::$name::$variant => Self::$variant),+ }
            }
        }
    };
}

mirror_enum!(CheckKind { Full, Mini });
mirror_enum!(DayPart {
    Morning,
    Afternoon,
    Evening,
    Anytime
});
mirror_enum!(TaskStatus {
    Open,
    Done,
    Cancelled
});
mirror_enum!(HabitState {
    New,
    Active,
    Recovery,
    Broken,
    Paused
});

#[derive(Debug, Clone, uniffi::Record)]
pub struct ScheduleEntry {
    pub from_date: String,
    pub schedule: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PauseEntry {
    pub from_date: String,
    pub to_date: Option<String>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CheckEntry {
    pub date: String,
    pub kind: CheckKind,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct HabitInput {
    pub start_date: String,
    pub archived: bool,
    pub schedules: Vec<ScheduleEntry>,
    pub pauses: Vec<PauseEntry>,
    pub checks: Vec<CheckEntry>,
}

impl From<HabitInput> for engine::HabitInput {
    fn from(h: HabitInput) -> Self {
        Self {
            start_date: h.start_date,
            archived: h.archived,
            schedules: h
                .schedules
                .into_iter()
                .map(|s| engine::ScheduleEntry {
                    from_date: s.from_date,
                    schedule: s.schedule,
                })
                .collect(),
            pauses: h
                .pauses
                .into_iter()
                .map(|p| engine::PauseEntry {
                    from_date: p.from_date,
                    to_date: p.to_date,
                })
                .collect(),
            checks: h
                .checks
                .into_iter()
                .map(|c| engine::CheckEntry {
                    date: c.date,
                    kind: c.kind.into(),
                })
                .collect(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct WeekProgress {
    pub done: u32,
    pub target: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct HabitStatus {
    pub state: HabitState,
    pub streak: u32,
    pub best_streak: u32,
    pub due_today: bool,
    pub today_check: Option<CheckKind>,
    pub week_progress: Option<WeekProgress>,
}

impl From<engine::HabitStatus> for HabitStatus {
    fn from(s: engine::HabitStatus) -> Self {
        Self {
            state: s.state.into(),
            streak: s.streak,
            best_streak: s.best_streak,
            due_today: s.due_today,
            today_check: s.today_check.map(Into::into),
            week_progress: s.week_progress.map(|w| WeekProgress {
                done: w.done,
                target: w.target,
            }),
        }
    }
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PlanHabit {
    pub id: String,
    pub day_part: DayPart,
    pub position: i32,
    pub habit: HabitInput,
}

impl From<PlanHabit> for engine::PlanHabit {
    fn from(h: PlanHabit) -> Self {
        Self {
            id: h.id,
            day_part: h.day_part.into(),
            position: i64::from(h.position),
            habit: h.habit.into(),
        }
    }
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PlanTask {
    pub id: String,
    pub status: TaskStatus,
    pub planned_date: Option<String>,
    pub day_part: Option<DayPart>,
    pub position: i32,
}

impl From<PlanTask> for engine::PlanTask {
    fn from(t: PlanTask) -> Self {
        Self {
            id: t.id,
            status: t.status.into(),
            planned_date: t.planned_date,
            day_part: t.day_part.map(Into::into),
            position: i64::from(t.position),
        }
    }
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PlannedHabit {
    pub id: String,
    pub day_part: DayPart,
    pub status: HabitStatus,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PlannedTask {
    pub id: String,
    pub day_part: DayPart,
    pub done: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct TodayPlan {
    pub habits: Vec<PlannedHabit>,
    pub tasks: Vec<PlannedTask>,
}

impl From<engine::TodayPlan> for TodayPlan {
    fn from(p: engine::TodayPlan) -> Self {
        Self {
            habits: p
                .habits
                .into_iter()
                .map(|h| PlannedHabit {
                    id: h.id,
                    day_part: h.day_part.into(),
                    status: h.status.into(),
                })
                .collect(),
            tasks: p
                .tasks
                .into_iter()
                .map(|t| PlannedTask {
                    id: t.id,
                    day_part: t.day_part.into(),
                    done: t.done,
                })
                .collect(),
        }
    }
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct VoteHabit {
    pub identity_id: String,
    pub check_dates: Vec<String>,
}

impl From<VoteHabit> for engine::VoteHabit {
    fn from(h: VoteHabit) -> Self {
        Self {
            identity_id: h.identity_id,
            check_dates: h.check_dates,
        }
    }
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct IdentityVotes {
    pub identity_id: String,
    pub votes: u32,
}

impl From<engine::IdentityVotes> for IdentityVotes {
    fn from(v: engine::IdentityVotes) -> Self {
        Self {
            identity_id: v.identity_id,
            votes: v.votes,
        }
    }
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CheckRecord {
    pub id: String,
    pub habit_id: String,
    pub date: String,
    pub kind: CheckKind,
    pub created_at: i64,
}

impl From<CheckRecord> for engine::CheckRecord {
    fn from(c: CheckRecord) -> Self {
        Self {
            id: c.id,
            habit_id: c.habit_id,
            date: c.date,
            kind: c.kind.into(),
            created_at: c.created_at,
        }
    }
}
