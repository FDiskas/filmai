import { createORPCClient, ORPCError } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { contract } from "@shared/contract";

const client: ContractRouterClient<typeof contract> = createORPCClient(
  new RPCLink({ url: () => `${location.origin}/rpc` }),
);

export const orpc = createTanstackQueryUtils(client);

/** The request got no answer at all. An `ORPCError` is an answer of the server. */
export const isNetworkError = (error: Error | null): boolean =>
  error !== null && !(error instanceof ORPCError);
