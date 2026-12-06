// Лента дат: пять дней вокруг сегодняшнего, день недели через понедельник.
// Календарь подменён простой реализацией на UTC-датах (в тестах Date можно).
import { ribbonDays, type Calendar } from "../model/ribbon";

const DAY_MS = 86_400_000;
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const calendar: Calendar = {
  addDays: (date, days) => fromMs(toMs(date) + days * DAY_MS),
  weekStart: (date) => {
    const weekday = (new Date(toMs(date)).getUTCDay() + 6) % 7;
    return fromMs(toMs(date) - weekday * DAY_MS);
  },
};

test("суббота в центре, неделя переходит через воскресенье", () => {
  expect(ribbonDays("2026-12-05", calendar)).toEqual([
    { date: "2026-12-03", weekday: 4, day: 3, isToday: false },
    { date: "2026-12-04", weekday: 5, day: 4, isToday: false },
    { date: "2026-12-05", weekday: 6, day: 5, isToday: true },
    { date: "2026-12-06", weekday: 7, day: 6, isToday: false },
    { date: "2026-12-07", weekday: 1, day: 7, isToday: false },
  ]);
});

test("переход через месяц и год", () => {
  expect(ribbonDays("2027-01-01", calendar).map((d) => [d.date, d.weekday])).toEqual([
    ["2026-12-30", 3],
    ["2026-12-31", 4],
    ["2027-01-01", 5],
    ["2027-01-02", 6],
    ["2027-01-03", 7],
  ]);
});
