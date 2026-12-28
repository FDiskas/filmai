import { CodeCreated } from "@shared/short-link";

const NOT_FOUND = 404;

const getCodePath = (path: string, code: string): string =>
  `${path}/${encodeURIComponent(code)}`;

/** Leaves a secret on the server for a limited time and returns the code for it. */
export const storeSecret = async (path: string, secret: object): Promise<string> => {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(secret),
  });
  if (!response.ok) throw new Error(`The server answered with ${response.status}.`);
  return CodeCreated.parse(await response.json()).code;
};

/** Returns the JSON text of the secret, or null when the code expired or was used. */
export const loadSecret = async (path: string, code: string): Promise<string | null> => {
  const response = await fetch(getCodePath(path, code)).catch(() => null);
  if (response?.status === NOT_FOUND) return null;
  if (!response?.ok) {
    throw new Error("The link could not be loaded. Check your connection and open it again.");
  }
  return response.text();
};

export const deleteSecret = async (path: string, code: string): Promise<void> => {
  await fetch(getCodePath(path, code), { method: "DELETE", keepalive: true });
};

/** Reads a code of the page URL and removes it from the address bar and the history. */
export const takeUrlCode = (parameter: string): string | null => {
  const url = new URL(location.href);
  const code = url.searchParams.get(parameter);
  if (code === null) return null;
  url.searchParams.delete(parameter);
  history.replaceState(history.state, "", url);
  return code;
};
