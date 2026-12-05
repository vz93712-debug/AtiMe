# Генерирует векторы правил R-SCH, R-STR, R-VOT, R-INB, R-CHK и окон дат:
#   python3 -I core/tests/vectors/gen_rules.py
# Ожидания записаны руками по тексту DOC-04 §3, а не посчитаны кодом:
# скрипт только разворачивает диапазоны дат в списки.
import json
from datetime import date, timedelta
from pathlib import Path

OUT = Path(__file__).parent
TODAY = "2026-12-05"  # суббота; неделя 2026-11-30 (пн) … 2026-12-06 (вс)


def days(first, last):
    d, end, out = date.fromisoformat(first), date.fromisoformat(last), []
    while d <= end:
        out.append(d.isoformat())
        d += timedelta(days=1)
    return out


def checks(*dates, kind="full"):
    return [{"date": d, "kind": kind} for d in dates]


DAILY = {"kind": "daily"}


def habit(start, schedule=DAILY, *, checks=(), pauses=(), history=None, archived=False):
    return {
        "start_date": start,
        "archived": archived,
        "schedules": history or [{"from_date": start, "schedule": schedule}],
        "pauses": list(pauses),
        "checks": list(checks),
    }


def status(state, streak, best, due, today_check=None, week=None):
    return {
        "state": state,
        "streak": streak,
        "best_streak": best,
        "due_today": due,
        "today_check": today_check,
        "week_progress": None if week is None else {"done": week[0], "target": week[1]},
    }


def case(name, h, expect, today=TODAY):
    return {"name": name, "today": today, "habit": h, "expect": expect}


def err(name, h, code, today=TODAY):
    return {"name": name, "today": today, "habit": h, "expect_error": code}


W1 = {"kind": "weekdays", "days": [1, 3, 5]}
MON = {"kind": "weekdays", "days": [1]}


def weekly(n):
    return {"kind": "weekly_count", "count": n}


habit_status = [
    case("R-STR-3 new: первый день, отметки нет", habit(TODAY), status("new", 0, 0, True)),
    case("R-STR-1: текущий выполненный период входит в стрик, но не завершён",
         habit(TODAY, checks=checks(TODAY)), status("new", 1, 1, True, "full")),
    case("R-STR-1: текущий неотмеченный день не пропуск",
         habit("2026-12-01", checks=checks(*days("2026-12-01", "2026-12-04"))),
         status("active", 4, 4, True)),
    case("R-STR-2: сегодня отмечено — стрик растёт",
         habit("2026-12-01", checks=checks(*days("2026-12-01", TODAY))),
         status("active", 5, 5, True, "full")),
    case("R-STR-3 recovery: один пропуск, стрик сохранён",
         habit("2026-12-01", checks=checks(*days("2026-12-01", "2026-12-03"))),
         status("recovery", 3, 3, True)),
    case("R-STR-2: отметка после пропуска продолжает серию",
         habit("2026-12-01", checks=checks(*days("2026-12-01", "2026-12-03"), TODAY)),
         status("recovery", 4, 4, True, "full")),
    case("R-STR-3 broken: два пропуска подряд",
         habit("2026-12-01", checks=checks("2026-12-01", "2026-12-02")),
         status("broken", 0, 2, True)),
    case("R-STR-2: после двух пропусков серия начинается заново",
         habit("2026-12-01", checks=checks("2026-12-01", "2026-12-02", TODAY)),
         status("broken", 1, 2, True, "full")),
    case("R-STR-2: одиночные пропуски через день серию не рвут",
         habit("2026-11-25", checks=checks("2026-11-25", "2026-11-27", "2026-11-29",
                                           "2026-12-01", "2026-12-03")),
         status("recovery", 5, 5, True)),
    case("R-STR-4: лучший стрик из прошлой серии",
         habit("2026-11-20", checks=checks(*days("2026-11-20", "2026-11-26"),
                                           "2026-11-30", "2026-12-02", "2026-12-04")),
         status("active", 3, 7, True)),
    case("R-STR-3 recovery: единственный завершённый период пропущен",
         habit("2026-12-04"), status("recovery", 0, 0, True)),
    case("R-STR-1: двухминутная версия засчитывает день",
         habit("2026-12-03", checks=checks("2026-12-03", kind="mini") + checks("2026-12-04")),
         status("active", 2, 2, True)),
    case("R-CHK-1: две отметки за день — остаётся full",
         habit(TODAY, checks=checks(TODAY, kind="mini") + checks(TODAY)),
         status("new", 1, 1, True, "full")),
    case("R-STR-1 weekdays: дни вне расписания не периоды",
         habit("2026-11-23", W1, checks=checks("2026-11-23", "2026-11-25", "2026-11-27",
                                               "2026-11-30", "2026-12-02", "2026-12-04")),
         status("active", 6, 6, False)),
    case("R-STR-3 weekdays: пропущена пятница",
         habit("2026-11-23", W1, checks=checks("2026-11-23", "2026-11-25", "2026-11-27",
                                               "2026-11-30", "2026-12-02")),
         status("recovery", 5, 5, False)),
    case("R-SCH-2: недельная привычка видна, пока не набрано count",
         habit("2026-11-23", weekly(3), checks=checks("2026-11-23", "2026-11-25", "2026-11-27",
                                                      "2026-11-30", "2026-12-02")),
         status("active", 1, 1, True, week=(2, 3))),
    case("R-SCH-2: count набран до сегодня — на неделе скрыта",
         habit("2026-11-23", weekly(3), checks=checks("2026-11-23", "2026-11-25", "2026-11-27",
                                                      "2026-11-30", "2026-12-01", "2026-12-02")),
         status("active", 2, 2, False, week=(3, 3))),
    case("R-SCH-2: сегодняшняя отметка не прячет привычку",
         habit("2026-11-23", weekly(3), checks=checks("2026-11-23", "2026-11-25", "2026-11-27",
                                                      "2026-11-30", "2026-12-01", TODAY)),
         status("active", 2, 2, True, "full", (3, 3))),
    case("R-STR-1 weekly_count: полная неделя без count — пропуск",
         habit("2026-11-16", weekly(3), checks=checks("2026-11-16", "2026-11-17", "2026-11-18",
                                                      "2026-11-23")),
         status("recovery", 1, 1, True, week=(0, 3))),
    case("R-STR-1 weekly_count: неполная первая неделя не пропуск",
         habit("2026-11-26", weekly(3), checks=checks("2026-11-26")),
         status("new", 0, 0, True, week=(0, 3))),
    case("FR-HAB-04: пауза не считается пропуском",
         habit("2026-11-28", checks=checks("2026-11-28", "2026-11-29", "2026-12-04"),
               pauses=[{"from_date": "2026-11-30", "to_date": "2026-12-03"}]),
         status("active", 3, 3, True)),
    case("R-STR-3 paused: сегодня внутри паузы",
         habit("2026-12-01", checks=checks(*days("2026-12-01", "2026-12-03")),
               pauses=[{"from_date": "2026-12-04", "to_date": None}]),
         status("paused", 3, 3, False)),
    case("FR-HAB-04 weekly_count: неделя с паузой не пропуск",
         habit("2026-11-16", weekly(2), checks=checks("2026-11-16", "2026-11-17"),
               pauses=[{"from_date": "2026-11-26", "to_date": "2026-11-29"}]),
         status("active", 1, 1, True, week=(0, 2))),
    case("R-SCH-1: архивная привычка не назначается, история считается",
         habit("2026-12-01", checks=checks(*days("2026-12-01", "2026-12-04")), archived=True),
         status("active", 4, 4, False)),
    case("R-SCH-1: до start_date привычка не назначена",
         habit("2026-12-10"), status("new", 0, 0, False)),
    case("R-SCH-3: прошлые дни оцениваются по прежнему расписанию",
         habit("2026-11-23", checks=checks(*days("2026-11-23", "2026-11-30")),
               history=[{"from_date": "2026-11-23", "schedule": DAILY},
                        {"from_date": "2026-11-30", "schedule": MON}]),
         status("active", 8, 8, False)),
    case("R-SCH-3: новое недельное расписание действует с сегодня",
         habit("2026-12-01", checks=checks(*days("2026-12-01", "2026-12-04")),
               history=[{"from_date": "2026-12-01", "schedule": DAILY},
                        {"from_date": TODAY, "schedule": weekly(2)}]),
         status("active", 4, 4, True, week=(0, 2))),
    case("R-SCH-3: записи истории в любом порядке",
         habit("2026-11-23", checks=checks(*days("2026-11-23", "2026-11-30")),
               history=[{"from_date": "2026-11-30", "schedule": MON},
                        {"from_date": "2026-11-23", "schedule": DAILY}]),
         status("active", 8, 8, False)),
    err("ошибка: два расписания с одной даты (R-SCH-3 правит запись)",
        habit("2026-12-01", history=[{"from_date": "2026-12-01", "schedule": DAILY},
                                     {"from_date": "2026-12-01", "schedule": MON}]),
        "invalid_habit"),
    err("ошибка: нет расписания", {**habit(TODAY), "schedules": []}, "invalid_habit"),
    err("ошибка: расписание вне формата", habit(TODAY, {"kind": "cron"}), "invalid_schedule"),
    err("ошибка: пауза кончается раньше начала",
        habit("2026-12-01", pauses=[{"from_date": "2026-12-03", "to_date": "2026-12-02"}]),
        "invalid_habit"),
    err("ошибка: дата отметки не YYYY-MM-DD", habit(TODAY, checks=checks("2026-12-5")),
        "invalid_date"),
    err("ошибка: today не дата", habit(TODAY), "invalid_date", today="сегодня"),
]


def task(id, status="open", planned=None, part=None, pos=0):
    return {"id": id, "status": status, "planned_date": planned, "day_part": part, "position": pos}


def plan_habit(id, part, pos, h):
    return {"id": id, "day_part": part, "position": pos, "habit": h}


today_plan = [{
    "name": "FR-TOD-01: привычки и задачи на сегодня по частям дня",
    "today": TODAY,
    "habits": [
        plan_habit("h1", "morning", 2, habit("2026-12-01")),
        plan_habit("h2", "morning", 1, habit("2026-12-01")),
        plan_habit("h3", "evening", 0, habit("2026-11-30", weekly(1), checks=checks("2026-12-01"))),
        plan_habit("h4", "anytime", 0, habit("2026-12-01", archived=True)),
        plan_habit("h5", "afternoon", 0, habit("2026-11-30", MON)),
        plan_habit("h6", "afternoon", 1, habit("2026-11-30", MON, checks=checks(TODAY))),
        plan_habit("h7", "morning", 0, habit("2026-12-01", pauses=[{"from_date": TODAY, "to_date": None}])),
        plan_habit("h8", "anytime", 5, habit("2026-11-30", weekly(2), checks=checks("2026-12-01"))),
    ],
    "tasks": [
        task("t1", planned=TODAY, pos=1),
        task("t2", "done", TODAY, "morning", 3),
        task("t3", "cancelled", TODAY, "morning"),
        task("t4", planned="2026-12-06"),
        task("t5"),
        task("t6", planned="2026-12-04", part="evening"),
        task("t7", planned=TODAY, part="morning", pos=1),
    ],
    "expect": {
        "habits": [["h2", "morning"], ["h1", "morning"], ["h6", "afternoon"], ["h8", "anytime"]],
        "tasks": [["t7", "morning", False], ["t2", "morning", True], ["t1", "anytime", False]],
    },
}]

inbox = [{
    "name": "R-INB-1: открытые без даты и просроченные, просроченные первыми",
    "today": TODAY,
    "tasks": [
        task("a", planned="2026-12-03", pos=5),
        task("b", planned="2026-12-01", pos=9),
        task("c", pos=2),
        task("d", pos=1),
        task("e", "done"),
        task("f", planned=TODAY),
        task("g", planned="2026-12-06"),
        task("h", "cancelled", "2026-12-01"),
        task("i", planned="2026-12-03", pos=1),
    ],
    "expect": ["b", "i", "a", "d", "c"],
}]

week_votes = [{
    "name": "R-VOT-1: голоса за неделю, full и mini одинаково, нули тоже",
    "week_start": "2026-12-03",
    "habits": [
        {"identity_id": "A", "check_dates": ["2026-11-29", "2026-11-30", "2026-12-02"]},
        {"identity_id": "A", "check_dates": ["2026-12-06", "2026-12-07"]},
        {"identity_id": "C", "check_dates": []},
        {"identity_id": "B", "check_dates": ["2026-12-01"]},
    ],
    "expect": [["A", 3], ["B", 1], ["C", 0]],
}]


def rec(id, habit_id, d, kind, created):
    return {"id": id, "habit_id": habit_id, "date": d, "kind": kind, "created_at": created}


resolve_checks = [{
    "name": "R-CHK-1: full важнее mini, затем раньше created_at, затем меньший id",
    "checks": [
        rec("r1", "h1", "2026-12-01", "mini", 100),
        rec("r2", "h1", "2026-12-01", "full", 200),
        rec("r3", "h1", "2026-12-02", "full", 300),
        rec("r4", "h1", "2026-12-02", "full", 250),
        rec("r5", "h2", "2026-12-01", "mini", 100),
        rec("x2", "h1", "2026-12-03", "mini", 100),
        rec("x1", "h1", "2026-12-03", "mini", 100),
    ],
    "expect": ["r1", "r3", "x2"],
}]

calendar = {
    "week_start": [
        ["2026-12-05", "2026-11-30"], ["2026-11-30", "2026-11-30"],
        ["2026-12-06", "2026-11-30"], ["2027-01-01", "2026-12-28"],
        ["2024-02-29", "2024-02-26"],
    ],
    "add_days": [
        ["2026-12-31", 1, "2027-01-01"], ["2024-03-01", -1, "2024-02-29"],
        ["2026-12-05", -7, "2026-11-28"], ["2026-12-05", 0, "2026-12-05"],
    ],
    "can_check": [
        [TODAY, TODAY, True], ["2026-12-04", TODAY, True],
        ["2026-12-03", TODAY, False], ["2026-12-06", TODAY, False],
    ],
    "review_week": [
        ["2026-12-05", None], ["2026-12-06", "2026-11-30"], ["2026-12-07", "2026-11-30"],
        ["2026-12-08", "2026-11-30"], ["2026-12-09", None],
    ],
}

schedule = [
    [{"kind": "daily"}, '{"kind":"daily"}'],
    [{"kind": "weekdays", "days": [5, 1, 3]}, '{"kind":"weekdays","days":[1,3,5]}'],
    [{"kind": "weekdays", "days": [1, 2, 3, 4, 5, 6, 7]}, '{"kind":"weekdays","days":[1,2,3,4,5,6,7]}'],
    [{"kind": "weekly_count", "count": 1}, '{"kind":"weekly_count","count":1}'],
    [{"kind": "weekly_count", "count": 6}, '{"kind":"weekly_count","count":6}'],
    [{"kind": "weekdays", "days": []}, None],
    [{"kind": "weekdays", "days": [1, 1]}, None],
    [{"kind": "weekdays", "days": [0]}, None],
    [{"kind": "weekly_count", "count": 7}, None],
    [{"kind": "weekly_count", "count": 0}, None],
    [{"kind": "daily", "extra": True}, None],
    [{"kind": "cron", "expr": "0 8 * * *"}, None],
]

suites = {
    "habit_status.json": {"function": "habit_status",
                          "rules": ["R-SCH-1", "R-SCH-2", "R-SCH-3", "R-STR-1", "R-STR-2",
                                    "R-STR-3", "R-STR-4", "R-CHK-1", "FR-HAB-04"],
                          "cases": habit_status},
    "today_plan.json": {"function": "today_plan", "rules": ["FR-TOD-01", "R-SCH-1", "R-SCH-2"],
                        "cases": today_plan},
    "inbox.json": {"function": "inbox", "rules": ["R-INB-1"], "cases": inbox},
    "week_votes.json": {"function": "week_votes", "rules": ["R-VOT-1"], "cases": week_votes},
    "resolve_checks.json": {"function": "resolve_checks", "rules": ["R-CHK-1"],
                            "cases": resolve_checks},
    "calendar.json": {"function": "calendar", "rules": ["R-TIME-1", "FR-HAB-06", "FR-REV-01"],
                      "cases": calendar},
    "validate_schedule.json": {"function": "validate_schedule", "rules": ["FR-HAB-03"],
                               "cases": [{"input": i, "expect": e} for i, e in schedule]},
}

for name, suite in suites.items():
    (OUT / name).write_text(json.dumps(suite, ensure_ascii=False, indent=2) + "\n")
