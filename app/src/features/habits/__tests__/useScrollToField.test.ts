import { act, renderHook } from "@testing-library/react-native";
import type { ScrollViewInstance } from "react-native";

import { useScrollToField } from "../ui/useScrollToField";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

async function setup() {
  const scrollTo = jest.fn();
  const { result } = await renderHook(() => useScrollToField());
  (result.current.scrollRef as { current: unknown }).current = { scrollTo } as unknown as ScrollViewInstance;
  result.current.remember("action", 300);
  return { scrollTo, hook: result.current };
}

test("прокрутка к полю с отступом и повтор после роста формы", async () => {
  const { scrollTo, hook } = await setup();
  hook.show("action");
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 284, animated: true });

  // Ошибки отрисовались, форма выросла: прокрутка повторяется один раз
  hook.onContentSizeChange();
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  expect(scrollTo).toHaveBeenCalledTimes(2);
  hook.onContentSizeChange();
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  expect(scrollTo).toHaveBeenCalledTimes(2);
});

test("рост формы позже не прокручивает к старой ошибке", async () => {
  const { scrollTo, hook } = await setup();
  hook.show("action");
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  hook.onContentSizeChange();
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  expect(scrollTo).toHaveBeenCalledTimes(1);
});

test("поле без известного положения не прокручивается", async () => {
  const { scrollTo, hook } = await setup();
  hook.show("dayPart");
  expect(scrollTo).not.toHaveBeenCalled();
});
