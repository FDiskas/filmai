import { type Clock, SECOND_MS } from "../time.ts";

export class CooldownError extends Error {}

export interface Cooldown {
  /** Throws when the same key started less than one cooldown ago. */
  readonly start: (key: string) => void;
}

export const createCooldown = (durationMs: number, now: Clock): Cooldown => {
  const startedAt = new Map<string, number>();

  const removeFinished = (): void => {
    for (const [key, time] of startedAt) {
      if (now() - time >= durationMs) startedAt.delete(key);
    }
  };

  return {
    start: (key) => {
      removeFinished();
      const previousStart = startedAt.get(key);
      if (previousStart !== undefined) {
        const secondsLeft = Math.ceil(
          (previousStart + durationMs - now()) / SECOND_MS,
        );
        throw new CooldownError(
          `This part was refreshed a moment ago. Try again in ${secondsLeft} s.`,
        );
      }
      startedAt.set(key, now());
    },
  };
};
