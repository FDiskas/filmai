import { describe, expect, test } from "bun:test";
import { openMemoryDatabase } from "../db/database.ts";
import { DAY_MS } from "../time.ts";
import {
  createCreditBudget,
  CreditsExhaustedError,
  STREAMING_AVAILABILITY_ACCOUNT,
  WATCHMODE_ACCOUNT,
} from "./credit-budget.ts";

const createBudget = () => {
  let time = Date.UTC(2026, 0, 31);
  const budget = createCreditBudget(openMemoryDatabase(), () => time, WATCHMODE_ACCOUNT);
  return {
    budget,
    skipDay: () => {
      time += DAY_MS;
    },
  };
};

describe("credit budget", () => {
  test("spending stops at the quota", () => {
    const { budget } = createBudget();
    budget.spend(2499);
    expect(budget.canSpend(1)).toBeTrue();
    expect(budget.canSpend(2)).toBeFalse();
  });

  test("the account numbers win over the own count", () => {
    const { budget } = createBudget();
    budget.spend(2);
    budget.syncAccount({ quota: 1000, used: 1000 });
    expect(() => budget.spend(1)).toThrow(CreditsExhaustedError);
  });

  test("each account has its own credits", () => {
    const database = openMemoryDatabase();
    const now = () => Date.UTC(2026, 0, 31);
    const watchmode = createCreditBudget(database, now, WATCHMODE_ACCOUNT);
    const main = createCreditBudget(database, now, STREAMING_AVAILABILITY_ACCOUNT);
    main.spend(1000);
    expect(main.canSpend(1)).toBeFalse();
    expect(watchmode.canSpend(2500)).toBeTrue();
  });

  test("a new month starts with new credits", () => {
    const { budget, skipDay } = createBudget();
    budget.spend(2500);
    expect(budget.canSpend(1)).toBeFalse();
    skipDay();
    expect(budget.canSpend(1)).toBeTrue();
  });
});
