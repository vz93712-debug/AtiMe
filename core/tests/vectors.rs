//! Общие тестовые векторы (DOC-04 §3). Те же JSON-файлы прогоняются
//! через привязки: TypeScript-фасад на клиенте и PyO3 в Django.

use atime_core::local_date;
use serde::Deserialize;

#[derive(Deserialize)]
struct Suite {
    function: String,
    cases: Vec<LocalDateCase>,
}

#[derive(Deserialize)]
struct LocalDateCase {
    name: String,
    moment_ms: i64,
    timezone: String,
    day_start: String,
    expect: Option<String>,
    expect_error: Option<String>,
}

#[test]
fn local_date_vectors() {
    let suite: Suite =
        serde_json::from_str(include_str!("vectors/local_date.json")).expect("valid JSON");
    assert_eq!(suite.function, "local_date");
    assert!(!suite.cases.is_empty());

    let mut failures = Vec::new();
    for case in &suite.cases {
        let got = local_date(case.moment_ms, &case.timezone, &case.day_start);
        let ok = match (&case.expect, &case.expect_error, &got) {
            (Some(want), None, Ok(date)) => want == date,
            (None, Some(code), Err(err)) => code == err.code(),
            _ => false,
        };
        if !ok {
            failures.push(format!(
                "{}: expected {:?}/{:?}, got {:?}",
                case.name, case.expect, case.expect_error, got
            ));
        }
    }
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}
