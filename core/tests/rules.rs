//! Векторы правил R-SCH, R-STR, R-VOT, R-INB, R-CHK (DOC-04 §3) из
//! `vectors/*.json`. Ожидания записаны руками в `vectors/gen_rules.py`.

use atime_core::{
    CheckEntry, CheckKind, CheckRecord, DayPart, HabitInput, HabitState, HabitStatus, PauseEntry,
    PlanHabit, PlanTask, ScheduleEntry, TaskStatus, VoteHabit, WeekProgress, add_days, can_check,
    habit_status, inbox, resolve_checks, review_week, today_plan, validate_schedule, week_start,
    week_votes,
};
use serde::Deserialize;
use serde_json::Value;

#[derive(Deserialize)]
struct Suite<T> {
    function: String,
    cases: T,
}

fn load<T: for<'de> Deserialize<'de>>(json: &str, function: &str) -> T {
    let suite: Suite<T> = serde_json::from_str(json).expect("valid vector JSON");
    assert_eq!(suite.function, function);
    suite.cases
}

fn kind(s: &str) -> CheckKind {
    match s {
        "full" => CheckKind::Full,
        "mini" => CheckKind::Mini,
        other => panic!("unknown check kind {other}"),
    }
}

fn part(s: &str) -> DayPart {
    match s {
        "morning" => DayPart::Morning,
        "afternoon" => DayPart::Afternoon,
        "evening" => DayPart::Evening,
        "anytime" => DayPart::Anytime,
        other => panic!("unknown day part {other}"),
    }
}

fn part_name(p: DayPart) -> &'static str {
    match p {
        DayPart::Morning => "morning",
        DayPart::Afternoon => "afternoon",
        DayPart::Evening => "evening",
        DayPart::Anytime => "anytime",
    }
}

#[derive(Deserialize)]
struct JsonHabit {
    start_date: String,
    archived: bool,
    schedules: Vec<JsonSchedule>,
    pauses: Vec<JsonPause>,
    checks: Vec<JsonCheck>,
}

#[derive(Deserialize)]
struct JsonSchedule {
    from_date: String,
    schedule: Value,
}

#[derive(Deserialize)]
struct JsonPause {
    from_date: String,
    to_date: Option<String>,
}

#[derive(Deserialize)]
struct JsonCheck {
    date: String,
    kind: String,
}

impl JsonHabit {
    fn input(&self) -> HabitInput {
        HabitInput {
            start_date: self.start_date.clone(),
            archived: self.archived,
            schedules: self
                .schedules
                .iter()
                .map(|s| ScheduleEntry {
                    from_date: s.from_date.clone(),
                    schedule: s.schedule.to_string(),
                })
                .collect(),
            pauses: self
                .pauses
                .iter()
                .map(|p| PauseEntry {
                    from_date: p.from_date.clone(),
                    to_date: p.to_date.clone(),
                })
                .collect(),
            checks: self
                .checks
                .iter()
                .map(|c| CheckEntry {
                    date: c.date.clone(),
                    kind: kind(&c.kind),
                })
                .collect(),
        }
    }
}

#[derive(Deserialize)]
struct JsonStatus {
    state: String,
    streak: u32,
    best_streak: u32,
    due_today: bool,
    today_check: Option<String>,
    week_progress: Option<JsonWeek>,
}

#[derive(Deserialize)]
struct JsonWeek {
    done: u32,
    target: u32,
}

impl JsonStatus {
    fn status(&self) -> HabitStatus {
        HabitStatus {
            state: match self.state.as_str() {
                "new" => HabitState::New,
                "active" => HabitState::Active,
                "recovery" => HabitState::Recovery,
                "broken" => HabitState::Broken,
                "paused" => HabitState::Paused,
                other => panic!("unknown state {other}"),
            },
            streak: self.streak,
            best_streak: self.best_streak,
            due_today: self.due_today,
            today_check: self.today_check.as_deref().map(kind),
            week_progress: self.week_progress.as_ref().map(|w| WeekProgress {
                done: w.done,
                target: w.target,
            }),
        }
    }
}

#[derive(Deserialize)]
struct StatusCase {
    name: String,
    today: String,
    habit: JsonHabit,
    expect: Option<JsonStatus>,
    expect_error: Option<String>,
}

#[test]
fn habit_status_vectors() {
    let cases: Vec<StatusCase> = load(include_str!("vectors/habit_status.json"), "habit_status");
    assert!(cases.len() >= 20);
    let mut failures = Vec::new();
    for c in &cases {
        let got = habit_status(&c.habit.input(), &c.today);
        let ok = match (&c.expect, &c.expect_error, &got) {
            (Some(want), None, Ok(status)) => want.status() == *status,
            (None, Some(code), Err(err)) => code == err.code(),
            _ => false,
        };
        if !ok {
            failures.push(format!("{}: got {got:?}", c.name));
        }
    }
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}

#[derive(Deserialize)]
struct JsonTask {
    id: String,
    status: String,
    planned_date: Option<String>,
    day_part: Option<String>,
    position: i64,
}

impl JsonTask {
    fn task(&self) -> PlanTask {
        PlanTask {
            id: self.id.clone(),
            status: match self.status.as_str() {
                "open" => TaskStatus::Open,
                "done" => TaskStatus::Done,
                "cancelled" => TaskStatus::Cancelled,
                other => panic!("unknown status {other}"),
            },
            planned_date: self.planned_date.clone(),
            day_part: self.day_part.as_deref().map(part),
            position: self.position,
        }
    }
}

#[derive(Deserialize)]
struct JsonPlanHabit {
    id: String,
    day_part: String,
    position: i64,
    habit: JsonHabit,
}

#[derive(Deserialize)]
struct PlanExpect {
    habits: Vec<(String, String)>,
    tasks: Vec<(String, String, bool)>,
}

#[derive(Deserialize)]
struct PlanCase {
    name: String,
    today: String,
    habits: Vec<JsonPlanHabit>,
    tasks: Vec<JsonTask>,
    expect: PlanExpect,
}

#[test]
fn today_plan_vectors() {
    let cases: Vec<PlanCase> = load(include_str!("vectors/today_plan.json"), "today_plan");
    for c in &cases {
        let habits: Vec<PlanHabit> = c
            .habits
            .iter()
            .map(|h| PlanHabit {
                id: h.id.clone(),
                day_part: part(&h.day_part),
                position: h.position,
                habit: h.habit.input(),
            })
            .collect();
        let tasks: Vec<PlanTask> = c.tasks.iter().map(JsonTask::task).collect();
        let plan = today_plan(&habits, &tasks, &c.today).expect(&c.name);
        let got_habits: Vec<(String, String)> = plan
            .habits
            .iter()
            .map(|h| (h.id.clone(), part_name(h.day_part).to_owned()))
            .collect();
        let got_tasks: Vec<(String, String, bool)> = plan
            .tasks
            .iter()
            .map(|t| (t.id.clone(), part_name(t.day_part).to_owned(), t.done))
            .collect();
        assert_eq!(got_habits, c.expect.habits, "{}", c.name);
        assert_eq!(got_tasks, c.expect.tasks, "{}", c.name);
    }
}

#[derive(Deserialize)]
struct InboxCase {
    name: String,
    today: String,
    tasks: Vec<JsonTask>,
    expect: Vec<String>,
}

#[test]
fn inbox_vectors() {
    let cases: Vec<InboxCase> = load(include_str!("vectors/inbox.json"), "inbox");
    for c in &cases {
        let tasks: Vec<PlanTask> = c.tasks.iter().map(JsonTask::task).collect();
        assert_eq!(
            inbox(&tasks, &c.today).expect(&c.name),
            c.expect,
            "{}",
            c.name
        );
    }
}

#[derive(Deserialize)]
struct JsonVoteHabit {
    identity_id: String,
    check_dates: Vec<String>,
}

#[derive(Deserialize)]
struct VotesCase {
    name: String,
    week_start: String,
    habits: Vec<JsonVoteHabit>,
    expect: Vec<(String, u32)>,
}

#[test]
fn week_votes_vectors() {
    let cases: Vec<VotesCase> = load(include_str!("vectors/week_votes.json"), "week_votes");
    for c in &cases {
        let habits: Vec<VoteHabit> = c
            .habits
            .iter()
            .map(|h| VoteHabit {
                identity_id: h.identity_id.clone(),
                check_dates: h.check_dates.clone(),
            })
            .collect();
        let got: Vec<(String, u32)> = week_votes(&habits, &c.week_start)
            .expect(&c.name)
            .into_iter()
            .map(|v| (v.identity_id, v.votes))
            .collect();
        assert_eq!(got, c.expect, "{}", c.name);
    }
}

#[derive(Deserialize)]
struct JsonRecord {
    id: String,
    habit_id: String,
    date: String,
    kind: String,
    created_at: i64,
}

#[derive(Deserialize)]
struct ResolveCase {
    name: String,
    checks: Vec<JsonRecord>,
    expect: Vec<String>,
}

#[test]
fn resolve_checks_vectors() {
    let cases: Vec<ResolveCase> = load(
        include_str!("vectors/resolve_checks.json"),
        "resolve_checks",
    );
    for c in &cases {
        let records: Vec<CheckRecord> = c
            .checks
            .iter()
            .map(|r| CheckRecord {
                id: r.id.clone(),
                habit_id: r.habit_id.clone(),
                date: r.date.clone(),
                kind: kind(&r.kind),
                created_at: r.created_at,
            })
            .collect();
        assert_eq!(
            resolve_checks(&records).expect(&c.name),
            c.expect,
            "{}",
            c.name
        );
    }
}

#[derive(Deserialize)]
struct CalendarCases {
    week_start: Vec<(String, String)>,
    add_days: Vec<(String, i32, String)>,
    can_check: Vec<(String, String, bool)>,
    review_week: Vec<(String, Option<String>)>,
}

#[test]
fn calendar_vectors() {
    let c: CalendarCases = load(include_str!("vectors/calendar.json"), "calendar");
    for (date, want) in &c.week_start {
        assert_eq!(&week_start(date).unwrap(), want, "week_start({date})");
    }
    for (date, n, want) in &c.add_days {
        assert_eq!(&add_days(date, *n).unwrap(), want, "add_days({date}, {n})");
    }
    for (date, today, want) in &c.can_check {
        assert_eq!(
            can_check(date, today).unwrap(),
            *want,
            "can_check({date}, {today})"
        );
    }
    for (today, want) in &c.review_week {
        assert_eq!(&review_week(today).unwrap(), want, "review_week({today})");
    }
}

#[derive(Deserialize)]
struct ScheduleCase {
    input: Value,
    expect: Option<String>,
}

#[test]
fn validate_schedule_vectors() {
    let cases: Vec<ScheduleCase> = load(
        include_str!("vectors/validate_schedule.json"),
        "validate_schedule",
    );
    for c in &cases {
        let got = validate_schedule(&c.input.to_string());
        match &c.expect {
            Some(want) => assert_eq!(got.as_ref(), Ok(want), "{}", c.input),
            None => assert_eq!(
                got.map_err(|e| e.code()),
                Err("invalid_schedule"),
                "{}",
                c.input
            ),
        }
    }
}
