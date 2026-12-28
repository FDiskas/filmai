import { describe, expect, test } from "bun:test";
import { openMemoryDatabase } from "../db/database.ts";
import { DAY_MS } from "../time.ts";
import { createCreditBudget, CreditsExhaustedError } from "./credit-budget.ts";

const createBudget = () => {
  let time = Date.UTC(2026, 0, 31);
  const budget = createCreditBudget(openMemoryDatabase(), () => time);
  return {
    budget,
    skipDay: () => {
      time += DAY_MS;
    },
  };
};

describe("credit budget", () => {
  test("scheduled imports stop at their share and users can go on", () => {
    const { budget } = createBudget();
    budget.spend("scheduled", 1750);
    expect(budget.canSpend("scheduled", 1)).toBeFalse();
    expect(budget.canSpend("user", 750)).toBeTrue();
    expect(budget.canSpend("user", 751)).toBeFalse();
  });

  test("scheduled imports leave a reserve when users spent a lot", () => {
    const { budget } = createBudget();
    budget.spend("user", 1999);
    expect(budget.canSpend("scheduled", 1)).toBeTrue();
    expect(budget.canSpend("scheduled", 2)).toBeFalse();
  });

  test("the account numbers win over the own count", () => {
    const { budget } = createBudget();
    budget.spend("user", 2);
    budget.syncAccount({ quota: 1000, used: 1000 });
    expect(() => budget.spend("user", 1)).toThrow(CreditsExhaustedError);
  });

  test("a new month starts with new credits", () => {
    const { budget, skipDay } = createBudget();
    budget.spend("user", 2500);
    expect(budget.canSpend("user", 1)).toBeFalse();
    skipDay();
    expect(budget.canSpend("scheduled", 1)).toBeTrue();
  });
});
