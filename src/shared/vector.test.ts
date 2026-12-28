import { expect, test } from "bun:test";
import { decodeVector, encodeVector } from "./vector.ts";

test("a vector survives encoding with a small rounding error", () => {
  const vector = [0, 1, -1, 0.5, -0.25];
  const decoded = [...decodeVector(encodeVector(vector))];
  const largestError = Math.max(
    ...decoded.map((value, index) => Math.abs(value - (vector[index] ?? 0))),
  );
  expect(largestError).toBeLessThan(0.005);
});
