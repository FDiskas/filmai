import { ORPCError } from "@orpc/server";
import { CooldownError } from "../films/cooldown.ts";
import type { Logger } from "../logger.ts";
import { getErrorMessage, SourceError } from "../sources/errors.ts";

/** Not 502, because proxies such as Cloudflare replace the body of a 502 response. */
const SOURCE_FAILURE_STATUS = 424;

/** Without this, oRPC hides the message of every error that is not an `ORPCError`. */
const toClientError = (error: unknown): Error => {
  if (error instanceof ORPCError) return error;
  const message = getErrorMessage(error);
  if (error instanceof SourceError) {
    return new ORPCError("SOURCE_FAILURE", {
      status: SOURCE_FAILURE_STATUS,
      message,
    });
  }
  if (error instanceof CooldownError) {
    return new ORPCError("TOO_MANY_REQUESTS", { message });
  }
  return new ORPCError("INTERNAL_SERVER_ERROR", { message });
};

export const createErrorInterceptor =
  (logger: Logger) =>
  async <Result>(options: {
    readonly path: readonly string[];
    next(): Promise<Result>;
  }): Promise<Result> => {
    try {
      return await options.next();
    } catch (error) {
      logger.error(`RPC ${options.path.join(".")}`, error);
      throw toClientError(error);
    }
  };
