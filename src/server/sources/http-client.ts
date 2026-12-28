import { z } from "zod";
import { SECOND_MS } from "../time.ts";
import { redactSecrets, SourceError } from "./errors.ts";
import { createLimiter, type LimiterOptions, type Sleep } from "./limiter.ts";

const REQUEST_TIMEOUT_MS = 20 * SECOND_MS;
const FIRST_RETRY_DELAY_MS = 500;
const MAX_RETRY_DELAY_MS = 30 * SECOND_MS;
const TOO_MANY_REQUESTS = 429;
const FIRST_SERVER_ERROR = 500;
const MAX_RAW_MESSAGE_LENGTH = 500;

/** Wikimedia rejects requests without a user agent. */
export const USER_AGENT = "film-catalog-server/1.0";

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** The outside world of the HTTP clients. Tests replace it. */
export interface Transport {
  readonly fetch: Fetch;
  readonly sleep: Sleep;
}

export interface HttpClientOptions {
  readonly rateLimit: LimiterOptions;
  readonly maxAttempts: number;
  readonly headers?: Record<string, string>;
  /** Values that must never appear in an error message. */
  readonly secrets?: readonly string[];
  readonly onResponse?: (response: Response) => void;
}

export interface HttpClient {
  readonly getJson: <Output>(
    url: string,
    schema: z.ZodType<Output>,
  ) => Promise<Output>;
}

/** The message fields of TMDB, Streaming Availability, Watchmode, KinoCheck and Wikimedia errors. */
const ErrorBody = z.object({
  status_message: z.string().optional(),
  errorMessage: z.string().optional(),
  statusMessage: z.string().optional(),
  message: z.string().optional(),
});

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const getRawMessage = (response: Response, body: string): string => {
  const parsed = ErrorBody.safeParse(parseJson(body)).data;
  const message =
    parsed?.status_message ??
    parsed?.errorMessage ??
    parsed?.statusMessage ??
    parsed?.message ??
    body.trim().slice(0, MAX_RAW_MESSAGE_LENGTH);
  return message === ""
    ? `HTTP ${response.status} ${response.statusText}`.trim()
    : message;
};

const isRetryable = (error: unknown): boolean =>
  !(error instanceof SourceError) ||
  error.status === TOO_MANY_REQUESTS ||
  (error.status !== null && error.status >= FIRST_SERVER_ERROR);

const getRetryDelay = (attempt: number, retryAfter: string | null): number => {
  const requestedSeconds = Number(retryAfter ?? Number.NaN);
  const delay = Number.isFinite(requestedSeconds)
    ? requestedSeconds * SECOND_MS
    : FIRST_RETRY_DELAY_MS * 2 ** (attempt - 1);
  return Math.min(delay, MAX_RETRY_DELAY_MS);
};

export const createHttpClient = (
  { fetch, sleep }: Transport,
  { rateLimit, maxAttempts, headers, secrets = [], onResponse }: HttpClientOptions,
): HttpClient => {
  const limiter = createLimiter(rateLimit, sleep);

  const toSourceError = (error: unknown): SourceError => {
    const message = error instanceof Error ? error.message : String(error);
    const status = error instanceof SourceError ? error.status : null;
    return new SourceError(redactSecrets(message, secrets), status);
  };

  const requestWithRetries = async (url: string): Promise<string> => {
    for (let attempt = 1; ; attempt += 1) {
      let retryAfter: string | null = null;
      try {
        return await limiter(async () => {
          const response = await fetch(url, {
            headers: { accept: "application/json", "user-agent": USER_AGENT, ...headers },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          });
          onResponse?.(response);
          retryAfter = response.headers.get("retry-after");
          const body = await response.text();
          if (response.ok) return body;
          throw new SourceError(getRawMessage(response, body), response.status);
        });
      } catch (error) {
        if (attempt >= maxAttempts || !isRetryable(error)) {
          throw toSourceError(error);
        }
        await sleep(getRetryDelay(attempt, retryAfter));
      }
    }
  };

  return {
    getJson: async (url, schema) => {
      const body = await requestWithRetries(url);
      const result = schema.safeParse(parseJson(body));
      if (result.success) return result.data;
      const { host } = new URL(url);
      throw new SourceError(
        `Unexpected response from ${host}: ${z.prettifyError(result.error)}`,
      );
    },
  };
};
