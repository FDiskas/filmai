import { describe, expect, test } from "bun:test";
import { describeError, isFailedImport, summarizeError } from "./describe-error.ts";

const createError = (message: string, stack: string): Error =>
  Object.assign(new TypeError(message), { stack });

describe("summarizeError", () => {
  test.each([
    [new TypeError("x is null"), "TypeError: x is null"],
    [{ type: "DatabaseHeldError" }, '{"type":"DatabaseHeldError"}'],
    ["text", "text"],
    [null, "null"],
    [undefined, "undefined"],
  ])("%p becomes one line", (error, summary) => {
    expect(summarizeError(error)).toBe(summary);
  });
});

describe("describeError", () => {
  test("a Chrome stack is not changed, because it starts with the message", () => {
    const stack = "TypeError: x is null\n    at main.js:1:2";
    expect(describeError(createError("x is null", stack))).toBe(stack);
  });

  test("a Safari stack gets the message", () => {
    expect(describeError(createError("x is null", "main@main.js:1:2"))).toBe(
      "TypeError: x is null\nmain@main.js:1:2",
    );
  });
});

describe("isFailedImport", () => {
  test.each([
    "Failed to fetch dynamically imported module: https://film.example/assets/a.js",
    "error loading dynamically imported module: https://film.example/assets/a.js",
    "Importing a module script failed.",
  ])("%s", (message) => {
    expect(isFailedImport(new TypeError(message))).toBe(true);
  });

  test("a failed API request is not a failed import", () => {
    expect(isFailedImport(new TypeError("Failed to fetch"))).toBe(false);
  });
});
