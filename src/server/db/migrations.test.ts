import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { MIGRATIONS } from "./migrations.ts";

const VERSION_WITH_WATCHMODE_TABLES = 3;

test("the direct offers keep the Watchmode links and are due for new ones", () => {
  const database = new Database(":memory:");
  const [oldMigrations, newMigrations] = [
    MIGRATIONS.slice(0, VERSION_WITH_WATCHMODE_TABLES),
    MIGRATIONS.slice(VERSION_WITH_WATCHMODE_TABLES),
  ];
  for (const migration of oldMigrations) database.run(migration);
  database.run(`
    INSERT INTO films (id, title, popularity, genre_ids, cast_members, certificates,
      has_provider_data, details_at, watchmode_checked_at)
    VALUES (1, 'Film', 1, '[]', '[]', '{}', 1, 5, 5);
    INSERT INTO watchmode_offers VALUES
      ('LT', 1, '[]', 5),
      ('US', 1, '[{"name":"Amazon","type":"rent","url":"https://a.example","price":3.99}]', 5);
    INSERT INTO watchmode_credits VALUES ('2026-12', 2500, 1724, 739);
  `);
  for (const migration of newMigrations) database.run(migration);

  expect(database.query("SELECT region, offers, fetched_at FROM direct_offers").values()).toEqual([
    ["LT", "[]", 5],
    ["US", '[{"name":"Amazon","type":"rent","url":"https://a.example","price":null}]', 5],
  ]);
  expect(database.query("SELECT direct_offers_checked_at FROM films").values()).toEqual([[null]]);
  expect(database.query("SELECT * FROM api_usage").values()).toEqual([
    ["watchmode", "2026-12", 2500, 1724],
  ]);
});
