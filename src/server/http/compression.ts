import { promisify } from "node:util";
import { gzip } from "node:zlib";

const MIN_COMPRESSED_BYTES = 1024;
const gzipAsync = promisify(gzip);

const acceptsGzip = (request: Request): boolean =>
  /\bgzip\b(?!\s*;\s*q=0(?:\.0*)?(?:\s*(?:,|$)))/i.test(
    request.headers.get("accept-encoding") ?? "",
  );

const isJson = (response: Response): boolean =>
  response.headers.get("content-type")?.includes("json") ?? false;

export const compressJson = async (
  request: Request,
  response: Response,
): Promise<Response> => {
  if (!isJson(response) || response.body === null) return response;
  const { status, statusText } = response;
  const headers = new Headers(response.headers);
  headers.append("vary", "accept-encoding");
  const body = new Uint8Array(await response.arrayBuffer());
  if (!acceptsGzip(request) || body.byteLength < MIN_COMPRESSED_BYTES) {
    return new Response(body, { status, statusText, headers });
  }
  headers.set("content-encoding", "gzip");
  headers.delete("content-length");
  const compressed = new Uint8Array(await gzipAsync(body));
  return new Response(compressed, { status, statusText, headers });
};
