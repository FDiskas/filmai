import { expect, test } from "bun:test";
import { getMissingApiKeys, parseConfig } from "./config.ts";

test("empty variables count as unset", () => {
  const config = parseConfig({ PORT: "", TMDB_API_KEY: " ", STREAMING_AVAILABILITY_API_KEY: "" });
  expect(config.port).toBe(3000);
  expect(config.maxAgeYears).toBe(20);
  expect(config.minMainRating).toBe(7);
  expect(config.evoluRelayUrl).toBe("ws://localhost:4000");
  expect(getMissingApiKeys(config)).toEqual(["TMDB_API_KEY", "STREAMING_AVAILABILITY_API_KEY"]);
});

test("an invalid value names the variable", () => {
  expect(() => parseConfig({ CATALOG_MAX_AGE_YEARS: "abc" })).toThrow(
    "CATALOG_MAX_AGE_YEARS",
  );
  expect(() => parseConfig({ EVOLU_RELAY_URL: "https://x.example" })).toThrow(
    "EVOLU_RELAY_URL",
  );
});
