import type { CodeCreated } from "@shared/short-link";
import type { z } from "zod";
import type { SecretStore } from "../secrets/secret-store.ts";

const NO_STORE = { "cache-control": "no-store" };

const createErrorResponse = (status: number, message: string): Response =>
  new Response(message, { status, headers: NO_STORE });

/** `POST <path>` stores a secret. `GET` and `DELETE <path>/:code` read and delete it. */
export const createSecretHandler = <Secret>(
  path: string,
  schema: z.ZodType<Secret>,
  secrets: SecretStore<Secret>,
) => {
  const create = async (request: Request): Promise<Response> => {
    const secret = schema.safeParse(await request.json().catch(() => null));
    if (!secret.success) return createErrorResponse(400, "Invalid data");
    const code = secrets.add(secret.data);
    if (code === null) return createErrorResponse(503, "Too many open codes");
    return Response.json({ code } satisfies CodeCreated, { headers: NO_STORE });
  };

  const read = (code: string): Response => {
    const secret = secrets.read(code);
    return secret === null
      ? createErrorResponse(404, "Not found")
      : Response.json(secret, { headers: NO_STORE });
  };

  const remove = (code: string): Response => {
    secrets.remove(code);
    return new Response(null, { status: 204, headers: NO_STORE });
  };

  return {
    matches: (pathname: string): boolean =>
      pathname === path || pathname.startsWith(`${path}/`),
    handle: async (request: Request): Promise<Response> => {
      const { pathname } = new URL(request.url);
      const isCollection = pathname === path;
      const code = pathname.slice(path.length + 1);
      if (isCollection && request.method === "POST") return create(request);
      if (!isCollection && request.method === "GET") return read(code);
      if (!isCollection && request.method === "DELETE") return remove(code);
      return createErrorResponse(405, "Method not allowed");
    },
  };
};
