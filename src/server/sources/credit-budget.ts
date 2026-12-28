import type { Database } from "bun:sqlite";
import type { Clock } from "../time.ts";
import { SourceError } from "./errors.ts";

export interface CreditAccount {
  /** The key of the account in the database. */
  readonly source: string;
  readonly displayName: string;
  /** Used until the API names the real quota. */
  readonly monthlyQuota: number;
}

export const STREAMING_AVAILABILITY_ACCOUNT: CreditAccount = {
  source: "streaming-availability",
  displayName: "Streaming Availability",
  monthlyQuota: 1000,
};

export const WATCHMODE_ACCOUNT: CreditAccount = {
  source: "watchmode",
  displayName: "Watchmode",
  monthlyQuota: 2500,
};

export interface AccountQuota {
  readonly quota: number;
  readonly used: number;
}

export interface CreditBudget {
  readonly canSpend: (credits: number) => boolean;
  /** Books the credits before the request, so that parallel requests cannot overspend. */
  readonly spend: (credits: number) => void;
  /** Takes over the numbers of the account, which are more exact than the own count. */
  readonly syncAccount: (account: AccountQuota) => void;
}

export class CreditsExhaustedError extends SourceError {}

export const createCreditBudget = (
  database: Database,
  now: Clock,
  { source, displayName, monthlyQuota }: CreditAccount,
): CreditBudget => {
  const select = database.query<AccountQuota, [string, string]>(
    "SELECT quota, used FROM api_usage WHERE source = ? AND month = ?",
  );
  const upsert = database.query(
    "INSERT OR REPLACE INTO api_usage (source, month, quota, used) VALUES (?, ?, ?, ?)",
  );

  const getMonth = (): string => new Date(now()).toISOString().slice(0, 7);
  const getUsage = (): AccountQuota =>
    select.get(source, getMonth()) ?? { quota: monthlyQuota, used: 0 };
  const saveUsage = ({ quota, used }: AccountQuota): void => {
    upsert.run(source, getMonth(), quota, used);
  };

  const canSpend = (credits: number): boolean => {
    const { quota, used } = getUsage();
    return used + credits <= quota;
  };

  return {
    canSpend,
    spend: (credits) => {
      const { quota, used } = getUsage();
      if (!canSpend(credits)) {
        throw new CreditsExhaustedError(
          `${displayName} credits are used up this month (${used} of ${quota} used)`,
        );
      }
      saveUsage({ quota, used: used + credits });
    },
    syncAccount: saveUsage,
  };
};
