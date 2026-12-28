import type { Logger } from "../logger.ts";

const MAX_CONSECUTIVE_FAILURES = 5;
const WORKER_COUNT = 4;

export interface ProcessContext {
  readonly signal: AbortSignal;
  readonly logger: Logger;
  /** Errors that make it useless to try the next film. */
  readonly isFatal?: (error: unknown) => boolean;
}

/**
 * Processes all films and goes on when one of them fails. Throws after several failures
 * in a row, because then the source itself has a problem.
 */
export const processEach = async (
  filmIds: readonly number[],
  processFilm: (filmId: number) => Promise<void>,
  { signal, logger, isFatal = () => false }: ProcessContext,
): Promise<void> => {
  const queue = filmIds.values();
  let consecutiveFailures = 0;
  let stop: { readonly reason: unknown } | null = null;

  const recordFailure = (filmId: number, error: unknown): void => {
    consecutiveFailures += 1;
    if (isFatal(error) || consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
      stop ??= { reason: error };
      return;
    }
    logger.error(`Film ${filmId} failed`, error);
  };

  const runWorker = async (): Promise<void> => {
    while (stop === null && !signal.aborted) {
      const { value: filmId } = queue.next();
      if (filmId === undefined) return;
      try {
        await processFilm(filmId);
        consecutiveFailures = 0;
      } catch (error) {
        recordFailure(filmId, error);
      }
    }
  };

  await Promise.all(Array.from({ length: WORKER_COUNT }, runWorker));
  const finalStop = stop as { readonly reason: unknown } | null;
  if (finalStop !== null) throw finalStop.reason;
};
