import { scrollTarget, type ScrollMetrics } from "../ui/scrollTarget";

// Форма шага 2: секции якоря, действия, мини-версии, части дня, расписания
const sectionTops = [300, 400, 520, 680, 800];
const base: ScrollMetrics = { top: 400, offset: 0, viewport: 700, content: 1400, sectionTops };

test("секция уже в верхней части экрана: не прокручивать", () => {
  expect(scrollTarget(base)).toBeNull();
  expect(scrollTarget({ ...base, offset: 300 })).toBeNull();
});

test("секция ниже верхних двух третей экрана: к верхнему краю с отступом", () => {
  expect(scrollTarget({ ...base, viewport: 500 })).toBe(384);
});

test("секция выше видимой части: к ней", () => {
  expect(scrollTarget({ ...base, offset: 600 })).toBe(384);
});

test("цель за нижним краем прокрутки: граница ближайшей секции сверху, заголовок не режется", () => {
  // max = 900 - 500 = 400: до 504 не докрутить, ближайшая граница не ниже края — 384
  expect(scrollTarget({ ...base, top: 520, viewport: 500, content: 900 })).toBe(384);
});

test("граница слишком далеко от секции с ошибкой: до нижнего края", () => {
  // max = 500, граница 384, но секция с ошибкой ушла бы в нижнюю половину экрана
  expect(scrollTarget({ ...base, top: 800, viewport: 500, content: 1000 })).toBe(500);
});

test("размеры ещё не измерены: к секции", () => {
  expect(scrollTarget({ ...base, viewport: 0, content: 0 })).toBe(384);
  expect(scrollTarget({ ...base, top: 10, viewport: 0 })).toBe(0);
});
