// Единственный источник текущего момента (FE-4). Репозитории получают часы
// аргументом, тесты подставляют свои.
export interface Clock {
  /** Текущий момент, миллисекунды UTC. */
  nowMs(): number;
}

export const systemClock: Clock = {
  nowMs: () => Date.now(),
};
