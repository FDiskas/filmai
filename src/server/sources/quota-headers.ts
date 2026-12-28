import type { AccountQuota } from "./credit-budget.ts";

const readCount = (headers: Headers, name: string): number | null => {
  const value = Number.parseInt(headers.get(name) ?? "", 10);
  return Number.isNaN(value) ? null : value;
};

/** The quota of the account, or null when the response does not name it. */
export const readQuota = (
  headers: Headers,
  names: { readonly quota: string; readonly used: string },
): AccountQuota | null => {
  const quota = readCount(headers, names.quota);
  const used = readCount(headers, names.used);
  return quota === null || used === null ? null : { quota, used };
};
