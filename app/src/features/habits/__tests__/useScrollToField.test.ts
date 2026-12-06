import { act, renderHook } from "@testing-library/react-native";
import type { LayoutChangeEvent, ScrollViewInstance } from "react-native";

import { useScrollToField } from "../ui/useScrollToField";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const layout = (height: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width: 400, height } } }) as LayoutChangeEvent;

async function setup() {
  const scrollTo = jest.fn();
  const { result } = await renderHook(() => useScrollToField());
  (result.current.scrollRef as { current: unknown }).current = { scrollTo } as unknown as ScrollViewInstance;
  const hook = result.current;
  hook.remember("anchor", 300);
  hook.remember("action", 400);
  hook.remember("days", 800);
  hook.scrollProps.onLayout(layout(500));
  hook.scrollProps.onContentSizeChange(400, 900);
  return { scrollTo, hook };
}

const flush = () =>
  act(async () => {
    jest.runOnlyPendingTimers();
  });

test("после роста формы цель пересчитывается: недостижимая становится достижимой", async () => {
  const { scrollTo, hook } = await setup();
  hook.show("days");
  // max = 900 - 500 = 400: до 784 не докрутить, граница 384 далеко от секции — нижний край
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 400, animated: true });

  // Ошибки отрисовались, форма выросла до 1400: теперь до секции можно докрутить
  hook.scrollProps.onContentSizeChange(400, 1400);
  await flush();
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 784, animated: true });
  expect(scrollTo).toHaveBeenCalledTimes(2);

  hook.scrollProps.onContentSizeChange(400, 1500);
  await flush();
  expect(scrollTo).toHaveBeenCalledTimes(2);
});

test("видимая секция не прокручивается", async () => {
  const { scrollTo, hook } = await setup();
  hook.scrollProps.onLayout(layout(700));
  hook.show("action");
  expect(scrollTo).not.toHaveBeenCalled();
});

test("рост формы позже не прокручивает к старой ошибке", async () => {
  const { scrollTo, hook } = await setup();
  hook.show("days");
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  hook.scrollProps.onContentSizeChange(400, 1400);
  await flush();
  expect(scrollTo).toHaveBeenCalledTimes(1);
});

test("поле без известного положения не прокручивается", async () => {
  const { scrollTo, hook } = await setup();
  hook.show("dayPart");
  expect(scrollTo).not.toHaveBeenCalled();
});
