import {
  emptyForm,
  formFromHabit,
  missingFields,
  parseDayPart,
  stepCount,
  toSchedule,
  toggleDay,
} from "../model/form";

describe("форма привычки", () => {
  test("пустая форма требует действие, двухминутку, часть дня и идентичность", () => {
    expect(missingFields(emptyForm(null, null))).toEqual(["action", "miniAction", "dayPart", "identityId"]);
    const filled = { ...emptyForm("evening", "id-1"), action: "читать", miniAction: "  страница " };
    expect(missingFields(filled)).toEqual([]);
    expect(missingFields({ ...filled, action: "   " })).toEqual(["action"]);
  });

  test("якорь можно пропустить, дни недели нужны только для этого вида", () => {
    const filled = { ...emptyForm("morning", "id-1"), action: "бег", miniAction: "кроссовки", anchor: "" };
    expect(missingFields(filled)).toEqual([]);
    expect(missingFields({ ...filled, scheduleKind: "weekdays" })).toEqual(["days"]);
    expect(missingFields({ ...filled, scheduleKind: "weekdays", days: [2] })).toEqual([]);
    expect(missingFields({ ...filled, scheduleKind: "weekly_count", days: [] })).toEqual([]);
  });

  test("toSchedule берёт только поля выбранного вида", () => {
    const form = { ...emptyForm("anytime", "id"), days: [1, 5], count: 4 };
    expect(toSchedule(form)).toEqual({ kind: "daily" });
    expect(toSchedule({ ...form, scheduleKind: "weekdays" })).toEqual({ kind: "weekdays", days: [1, 5] });
    expect(toSchedule({ ...form, scheduleKind: "weekly_count" })).toEqual({ kind: "weekly_count", count: 4 });
  });

  test("formFromHabit раскладывает сохранённое расписание по полям", () => {
    const base = { action: "a", miniAction: "m", anchor: null, dayPart: "evening" as const, identityId: "i" };
    expect(formFromHabit({ ...base, schedule: { kind: "weekdays", days: [2, 4] } })).toMatchObject({
      anchor: "",
      scheduleKind: "weekdays",
      days: [2, 4],
      count: 3,
    });
    expect(formFromHabit({ ...base, schedule: { kind: "weekly_count", count: 5 } })).toMatchObject({
      scheduleKind: "weekly_count",
      days: [],
      count: 5,
    });
  });

  test("дни переключаются и остаются по порядку, счётчик держится в пределах", () => {
    expect(toggleDay([1, 5], 3)).toEqual([1, 3, 5]);
    expect(toggleDay([1, 3, 5], 3)).toEqual([1, 5]);
    expect(stepCount(1, -1)).toBe(1);
    expect(stepCount(6, 1)).toBe(6);
    expect(stepCount(3, 1)).toBe(4);
  });

  test("часть дня из адреса принимается только из словаря", () => {
    expect(parseDayPart("evening")).toBe("evening");
    expect(parseDayPart("night")).toBeNull();
    expect(parseDayPart(null)).toBeNull();
  });
});
