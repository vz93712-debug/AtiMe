import { act, renderHook } from "@testing-library/react-native";

import { mapSubscribable, useObservable, type Subscribable } from "../useObservable";

function subject<T>() {
  const listeners = new Set<(value: T) => void>();
  const source: Subscribable<T> = {
    subscribe(next) {
      listeners.add(next);
      return { unsubscribe: () => listeners.delete(next) };
    },
  };
  return { source, emit: (value: T) => listeners.forEach((l) => l(value)), listeners };
}

test("значение приходит из источника, отписка при размонтировании", async () => {
  const s = subject<number[]>();
  let renders = 0;
  const hook = await renderHook(() => {
    renders += 1;
    return useObservable(() => mapSubscribable(s.source, (rows) => rows.length), []);
  });
  expect(hook.result.current).toBeUndefined();
  const rows = [1, 2];
  await act(() => s.emit(rows));
  expect(hook.result.current).toBe(2);

  // Тот же массив, но изменённый: экран всё равно перерисовывается.
  const before = renders;
  rows.push(3);
  await act(() => s.emit(rows));
  expect(hook.result.current).toBe(3);
  expect(renders).toBeGreaterThan(before);

  await hook.unmount();
  expect(s.listeners.size).toBe(0);
});

test("источник null — нет подписки и значения", async () => {
  const hook = await renderHook(() => useObservable<number>(() => null, []));
  expect(hook.result.current).toBeUndefined();
});
