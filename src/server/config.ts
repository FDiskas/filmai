import { resolve } from "node:path";
import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value === "" ? undefined : value));

/** Docker and `.env` files pass an unset variable as an empty string. */
const withDefault = <Output>(
  schema: z.ZodType<Output, string>,
  fallback: string,
) => optionalText.transform((value) => value ?? fallback).pipe(schema);

const Environment = z.object({
  NODE_ENV: optionalText,
  PORT: withDefault(z.coerce.number<string>().int().min(1).max(65_535), "3000"),
  DATA_DIR: withDefault(z.string(), "./data"),
  TMDB_API_KEY: optionalText,
  STREAMING_AVAILABILITY_API_KEY: optionalText,
  WATCHMODE_API_KEY: optionalText,
  EVOLU_RELAY_URL: withDefault(
    z.url({ protocol: /^wss?$/ }),
    "ws://localhost:4000",
  ),
  CATALOG_MAX_AGE_YEARS: withDefault(
    z.coerce.number<string>().int().min(1).max(200),
    "20",
  ),
  MAIN_CATALOG_MIN_IMDB_RATING: withDefault(
    z.coerce.number<string>().min(1).max(10),
    "7",
  ),
});

export interface Config {
  readonly port: number;
  readonly dataDir: string;
  readonly tmdbApiKey: string | undefined;
  readonly streamingAvailabilityApiKey: string | undefined;
  /** Optional, because Watchmode is only the fallback. */
  readonly watchmodeApiKey: string | undefined;
  readonly evoluRelayUrl: string;
  readonly maxAgeYears: number;
  readonly minMainRating: number;
  readonly isProduction: boolean;
}

export const parseConfig = (
  environment: Record<string, string | undefined>,
): Config => {
  const result = Environment.safeParse(environment);
  if (!result.success) {
    throw new Error(
      `Invalid server configuration:\n${z.prettifyError(result.error)}`,
    );
  }
  const values = result.data;
  return {
    port: values.PORT,
    dataDir: resolve(values.DATA_DIR),
    tmdbApiKey: values.TMDB_API_KEY,
    streamingAvailabilityApiKey: values.STREAMING_AVAILABILITY_API_KEY,
    watchmodeApiKey: values.WATCHMODE_API_KEY,
    evoluRelayUrl: values.EVOLU_RELAY_URL,
    maxAgeYears: values.CATALOG_MAX_AGE_YEARS,
    minMainRating: values.MAIN_CATALOG_MIN_IMDB_RATING,
    isProduction: values.NODE_ENV === "production",
  };
};

export const getMissingApiKeys = (config: Config): string[] => [
  ...(config.tmdbApiKey === undefined ? ["TMDB_API_KEY"] : []),
  ...(config.streamingAvailabilityApiKey === undefined
    ? ["STREAMING_AVAILABILITY_API_KEY"]
    : []),
];
