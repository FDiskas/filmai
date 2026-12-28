import type { Database } from "bun:sqlite";
import type { Clock } from "../time.ts";
import { SourceError } from "./errors.ts";

const FREE_PLAN_MONTHLY_CREDITS = 2500;
/** Scheduled imports may use at most this part of the monthly credits. */
const SCHEDULED_SHARE = 0.7;
/** Scheduled imports stop when only this part of the monthly credits is left. */
const USER_RESERVE = 0.2;

export type CreditPurpose = "user" | "scheduled";

export interface AccountQuota {
  readonly quota: number;
  readonly used: number;
}

interface CreditUsage extends AccountQuota {
  readonly scheduledUsed: number;
}

export interface CreditBudget {
  readonly canSpend: (purpose: CreditPurpose, credits: number) => boolean;
  /** Books the credits before the request, so that parallel requests cannot overspend. */
  readonly spend: (purpose: CreditPurpose, credits: number) => void;
  /** Takes over the numbers of the account, which are more exact than the own count. */
  readonly syncAccount: (account: AccountQuota) => void;
}

export class CreditsExhaustedError extends SourceError {}

export const createCreditBudget = (
  database: Database,
  now: Clock,
): CreditBudget => {
  const select = database.query<CreditUsage, [string]>(
    "SELECT quota, used, scheduled_used AS scheduledUsed FROM watchmode_credits WHERE month = ?",
  );
  const upsert = database.query(
    `INSERT OR REPLACE INTO watchmode_credits (month, quota, used, scheduled_used)
     VALUES (?, ?, ?, ?)`,
  );

  const getMonth = (): string => new Date(now()).toISOString().slice(0, 7);
  const getUsage = (): CreditUsage =>
    select.get(getMonth()) ?? {
      quota: FREE_PLAN_MONTHLY_CREDITS,
      used: 0,
      scheduledUsed: 0,
    };
  const saveUsage = ({ quota, used, scheduledUsed }: CreditUsage): void => {
    upsert.run(getMonth(), quota, used, scheduledUsed);
  };

  const canSpend = (purpose: CreditPurpose, credits: number): boolean => {
    const { quota, used, scheduledUsed } = getUsage();
    const creditsLeft = quota - used - credits;
    if (purpose === "user") return creditsLeft >= 0;
    return (
      scheduledUsed + credits <= quota * SCHEDULED_SHARE &&
      creditsLeft >= quota * USER_RESERVE
    );
  };

  return {
    canSpend,
    spend: (purpose, credits) => {
      const usage = getUsage();
      if (!canSpend(purpose, credits)) {
        throw new CreditsExhaustedError(
          `Watchmode credits for ${purpose} requests are used up this month (${usage.used} of ${usage.quota} used)`,
        );
      }
      saveUsage({
        quota: usage.quota,
        used: usage.used + credits,
        scheduledUsed:
          usage.scheduledUsed + (purpose === "scheduled" ? credits : 0),
      });
    },
    syncAccount: ({ quota, used }) => {
      saveUsage({ quota, used, scheduledUsed: getUsage().scheduledUsed });
    },
  };
};
