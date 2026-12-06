//! Голоса идентичностей (R-VOT-1) и разрешение конфликтов отметок (R-CHK-1).

use std::collections::{BTreeMap, HashMap};

use crate::EngineError;
use crate::calendar::Day;
use crate::habit::CheckKind;

/// Отметки одной привычки для подсчёта голосов.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct VoteHabit {
    pub identity_id: String,
    /// Даты отметок привычки (не удалённых).
    pub check_dates: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct IdentityVotes {
    pub identity_id: String,
    pub votes: u32,
}

/// Голоса за неделю, в которую попадает `week_start` (R-VOT-1): число
/// отметок привычек идентичности, `full` и `mini` весят одинаково.
/// Идентичности без отметок тоже попадают в ответ, с нулём.
pub fn week_votes(
    habits: &[VoteHabit],
    week_start: &str,
) -> Result<Vec<IdentityVotes>, EngineError> {
    let monday = Day::parse("week_start", week_start)?.week_start();
    let sunday = monday.add(6);
    let mut votes: BTreeMap<&str, u32> = BTreeMap::new();
    for h in habits {
        let mut n = 0u32;
        for date in &h.check_dates {
            let day = Day::parse("date", date)?;
            n += u32::from(monday <= day && day <= sunday);
        }
        *votes.entry(&h.identity_id).or_default() += n;
    }
    Ok(votes
        .into_iter()
        .map(|(id, votes)| IdentityVotes {
            identity_id: id.to_owned(),
            votes,
        })
        .collect())
}

/// Отметка из БД для разрешения конфликтов после синхронизации.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CheckRecord {
    pub id: String,
    pub habit_id: String,
    pub date: String,
    pub kind: CheckKind,
    pub created_at: i64,
}

/// R-CHK-1: на пару (habit_id, date) остаётся одна отметка — `full` важнее
/// `mini`, при равенстве более ранняя по `created_at`, затем меньший id.
/// Возвращает id отметок, которые нужно мягко удалить, в порядке входа.
pub fn resolve_checks(checks: &[CheckRecord]) -> Result<Vec<String>, EngineError> {
    let mut winners: HashMap<(&str, Day), &CheckRecord> = HashMap::new();
    for c in checks {
        let key = (c.habit_id.as_str(), Day::parse("date", &c.date)?);
        let rank = |r: &CheckRecord| (r.kind, r.created_at, r.id.clone());
        winners
            .entry(key)
            .and_modify(|w| {
                if rank(c) < rank(w) {
                    *w = c;
                }
            })
            .or_insert(c);
    }
    Ok(checks
        .iter()
        .filter(|c| {
            Day::parse("date", &c.date)
                .ok()
                .and_then(|d| winners.get(&(c.habit_id.as_str(), d)))
                .is_none_or(|w| !std::ptr::eq(*w, *c))
        })
        .map(|c| c.id.clone())
        .collect())
}
