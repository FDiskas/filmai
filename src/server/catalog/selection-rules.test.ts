import { describe, expect, test } from "bun:test";
import { TEST_NOW } from "../testing/fakes.ts";
import { createBackfillRules, getQualityLimits } from "./selection-rules.ts";

const LIMITS = { maxAgeYears: 20, minMainRating: 7 };
const MAIN = { minImdbRating: 7, minImdbVotes: 5000 };
const OLD = { minImdbRating: 7.5, minImdbVotes: 50_000 };

describe("getQualityLimits", () => {
  test.each([
    ["the day of the import", "2026-01-15", MAIN],
    ["the first day of the main catalog", "2006-01-15", MAIN],
    ["the last day of the classics", "2006-01-14", OLD],
    ["a future release", "2026-01-16", null],
    ["an unknown release date", null, null],
  ])("%s", (_, releaseDate, expected) => {
    expect(getQualityLimits(releaseDate, LIMITS, TEST_NOW)).toEqual(expected);
  });
});

describe("createBackfillRules", () => {
  const rules = createBackfillRules(LIMITS, TEST_NOW);
  const periods = rules.map(({ rule: { filters } }) => [
    filters["primary_release_date.gte"],
    filters["primary_release_date.lte"],
  ]);

  test("has one rule for each release year of the main catalog", () => {
    expect(rules.map(({ year }) => year)).toEqual(
      Array.from({ length: 21 }, (_, index) => 2006 + index),
    );
  });

  test("starts at the first day of the main catalog and ends today", () => {
    expect(periods[0]).toEqual(["2006-01-15", "2006-12-31"]);
    expect(periods[1]).toEqual(["2007-01-01", "2007-12-31"]);
    expect(periods.at(-1)).toEqual(["2026-01-01", "2026-01-15"]);
  });
});
