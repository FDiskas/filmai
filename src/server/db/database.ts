import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { MIGRATIONS } from "./migrations.ts";

const DATABASE_FILE_NAME = "catalog.sqlite";

const migrate = (database: Database): void => {
  const row = database
    .query<{ user_version: number }, []>("PRAGMA user_version")
    .get();
  const currentVersion = row?.user_version ?? 0;
  MIGRATIONS.slice(currentVersion).forEach((migration, index) => {
    database.transaction(() => {
      database.run(migration);
      database.run(`PRAGMA user_version = ${currentVersion + index + 1}`);
    })();
  });
};

const prepare = (database: Database): Database => {
  database.run("PRAGMA journal_mode = WAL");
  database.run("PRAGMA synchronous = NORMAL");
  database.run("PRAGMA busy_timeout = 5000");
  migrate(database);
  return database;
};

export const openDatabase = (dataDir: string): Database => {
  mkdirSync(dataDir, { recursive: true });
  return prepare(
    new Database(join(dataDir, DATABASE_FILE_NAME), {
      create: true,
      strict: true,
    }),
  );
};

export const openMemoryDatabase = (): Database =>
  prepare(new Database(":memory:", { strict: true }));
