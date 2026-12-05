// Подписка компонента на реактивный источник (запрос WatermelonDB и т. п.).
// Данные читаются из БД, а не копируются в стор (FE-8).
import { useEffect, useState, type DependencyList } from "react";

export interface Subscribable<T> {
  subscribe(next: (value: T) => void): { unsubscribe(): void };
}

/** Источник, который пропускает каждое значение через fn. */
export function mapSubscribable<T, R>(source: Subscribable<T>, fn: (value: T) => R): Subscribable<R> {
  return {
    subscribe: (next) => source.subscribe((value) => next(fn(value))),
  };
}

/**
 * Последнее значение источника; undefined, пока он ничего не прислал или
 * source вернул null. Источник пересоздаётся при смене deps.
 */
export function useObservable<T>(
  source: () => Subscribable<T> | null,
  deps: DependencyList,
): T | undefined {
  // Обёртка: каждое значение перерисовывает компонент, даже если источник
  // прислал тот же массив, что и в прошлый раз.
  const [box, setBox] = useState<{ value: T } | undefined>(undefined);
  useEffect(() => {
    const observable = source();
    if (observable === null) return undefined;
    const subscription = observable.subscribe((value) => setBox({ value }));
    return () => {
      subscription.unsubscribe();
      setBox(undefined);
    };
    // deps задаёт вызывающий: источник создаётся из них
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return box?.value;
}
