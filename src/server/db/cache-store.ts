import type { Database } from "bun:sqlite";
import type { Clock } from "../time.ts";

export interface CacheStore {
  /** Undefined when the entry is missing or older than `maxAgeMs`. */
  readonly get: <Value>(key: string, maxAgeMs?: number) => Value | undefined;
  readonly set: (key: string, value: unknown) => void;
  readonly remove: (key: string) => void;
}

export const createCacheStore = (database: Database, now: Clock): CacheStore => {
  const select = database.query<
    { value: string; stored_at: number },
    [string]
  >("SELECT value, stored_at FROM cache_entries WHERE key = ?");
  const upsert = database.query(
    `INSERT INTO cache_entries (key, value, stored_at) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, stored_at = excluded.stored_at`,
  );
  const remove = database.query("DELETE FROM cache_entries WHERE key = ?");

  return {
    get: <Value>(key: string, maxAgeMs = Number.POSITIVE_INFINITY) => {
      const row = select.get(key);
      if (row === null || now() - row.stored_at > maxAgeMs) return undefined;
      return JSON.parse(row.value) as Value;
    },
    set: (key, value) => {
      upsert.run(key, JSON.stringify(value), now());
    },
    remove: (key) => {
      remove.run(key);
    },
  };
};
