import { describe, expect, test } from "bun:test";
import { isTitleMatch, isWholeTitle } from "./title-search.ts";

describe("isTitleMatch", () => {
  test.each([
    ["Dune", "dune"],
    ["Dune: Part Two", "dune two"],
    ["Amélie", "AMELIE"],
    ["The Matrix", "matr"],
    ["Spider-Man: No Way Home", "spiderman"],
    ["Ocean's Eleven", "oceans eleven"],
    ["WALL·E", "walle"],
  ])("%s matches %s", (title, query) => {
    expect(isTitleMatch(title, query)).toBe(true);
  });

  test.each([
    ["Anatomy of a Fall", "dune"],
    ["Anatomie d'une chute", "dune"],
    ["Without Limits", "it"],
    ["Dune", "dune two"],
    ["Dune", "  "],
    ["Dune", "!?"],
  ])("%s does not match %p", (title, query) => {
    expect(isTitleMatch(title, query)).toBe(false);
  });
});

test.each([
  ["Spider-Man", "spiderman", true],
  ["Amélie", "amelie", true],
  ["Dune: Part Two", "dune", false],
  ["春光乍洩", "", false],
])("%s is the whole title for %p: %p", (title, query, expected) => {
  expect(isWholeTitle(title, query)).toBe(expected);
});
