export interface LimiterOptions {
  readonly maxConcurrent: number;
  /** The shortest time between the starts of two tasks. */
  readonly minIntervalMs: number;
}

export type Sleep = (milliseconds: number) => Promise<void>;

export type Limiter = <Result>(task: () => Promise<Result>) => Promise<Result>;

export const createLimiter = (
  { maxConcurrent, minIntervalMs }: LimiterOptions,
  sleep: Sleep = Bun.sleep,
): Limiter => {
  const waiting: (() => void)[] = [];
  let activeCount = 0;
  let nextStartAt = 0;

  const acquire = async (): Promise<void> => {
    if (activeCount < maxConcurrent) {
      activeCount += 1;
      return;
    }
    await new Promise<void>((resolve) => waiting.push(resolve));
  };

  // A released slot goes straight to the next waiting task, so the count stays the same.
  const release = (): void => {
    const startNext = waiting.shift();
    if (startNext === undefined) activeCount -= 1;
    else startNext();
  };

  const waitForInterval = async (): Promise<void> => {
    const now = performance.now();
    const startAt = Math.max(now, nextStartAt);
    nextStartAt = startAt + minIntervalMs;
    if (startAt > now) await sleep(startAt - now);
  };

  return async (task) => {
    await acquire();
    try {
      await waitForInterval();
      return await task();
    } finally {
      release();
    }
  };
};
