import { describe, expect, it } from "vitest";
import {
  countsTowardTotals,
  inTrial,
  spendingByCategory,
  summarizeSpending,
} from "./spending";
import type { Subscription } from "./types";

let nextId = 0;
function sub(overrides: Partial<Subscription>): Subscription {
  return {
    id: String(nextId++),
    name: "Netflix",
    label: null,
    category: "streaming",
    price: 10,
    currency: "USD",
    billing_cycle: "monthly",
    season_start_month: null,
    season_end_month: null,
    next_billing_date: "2026-12-10",
    is_trial: false,
    trial_end_date: null,
    status: "active",
    ...overrides,
  };
}

const TODAY = "2026-12-06";
const trial = (trial_end_date: string, more: Partial<Subscription> = {}) =>
  sub({
    name: "Xbox Game Pass",
    price: 19.99,
    is_trial: true,
    trial_end_date,
    next_billing_date: trial_end_date,
    ...more,
  });

describe("inTrial / countsTowardTotals", () => {
  it("a trial doesn't count until its end date, the day it's first charged", () => {
    expect(inTrial(trial("2026-12-08"), TODAY)).toBe(true);
    expect(countsTowardTotals(trial("2026-12-08"), TODAY)).toBe(false);
    // Ends today: charged today, so it counts.
    expect(inTrial(trial(TODAY), TODAY)).toBe(false);
    expect(countsTowardTotals(trial(TODAY), TODAY)).toBe(true);
    // Ended last week and wasn't cancelled: being paid for.
    expect(countsTowardTotals(trial("2026-11-30"), TODAY)).toBe(true);
  });
  it("paused and cancelled subs never count, trial or not", () => {
    for (const status of ["paused", "cancelled"] as const) {
      expect(countsTowardTotals(sub({ status }), TODAY)).toBe(false);
      expect(inTrial(trial("2026-12-08", { status }), TODAY)).toBe(false);
    }
  });
});

describe("summarizeSpending", () => {
  it("is all zeros with no subscriptions", () => {
    expect(summarizeSpending([], TODAY)).toEqual({
      paying: { monthly: 0, yearly: 0, count: 0 },
      trials: { monthly: 0, yearly: 0, count: 0 },
    });
  });

  it("totals what's being paid, keeping trials separate", () => {
    const summary = summarizeSpending(
      [
        sub({ price: 15.49 }),
        sub({ name: "Amazon Prime", price: 139, billing_cycle: "yearly" }),
        // Three Twitch subs: same name, all counted.
        sub({ name: "Twitch", label: "a", price: 5.99 }),
        sub({ name: "Twitch", label: "b", price: 5.99 }),
        sub({ name: "Twitch", label: "c", price: 5.99 }),
        trial("2026-12-08"),
        sub({ name: "Old", price: 50, status: "cancelled" }),
        sub({ name: "Break", price: 50, status: "paused" }),
      ],
      TODAY,
    );
    expect(summary.paying.count).toBe(5);
    expect(summary.paying.monthly).toBeCloseTo(15.49 + 139 / 12 + 3 * 5.99, 10);
    expect(summary.paying.yearly).toBeCloseTo(
      15.49 * 12 + 139 + 3 * 5.99 * 12,
      10,
    );
    expect(summary.trials).toEqual({
      monthly: 19.99,
      yearly: 19.99 * 12,
      count: 1,
    });
  });

  it("counts seasonal plans only in season for the month, once for the year", () => {
    const nba = sub({
      name: "NBA League Pass",
      category: "sports",
      price: 109.99,
      billing_cycle: "seasonal",
      season_start_month: 10,
      season_end_month: 6,
      next_billing_date: "2027-10-01",
    });
    const december = summarizeSpending([nba], "2026-12-06").paying;
    expect(december.monthly).toBeCloseTo(109.99 / 9, 10);
    expect(december.yearly).toBeCloseTo(109.99, 10);
    expect(summarizeSpending([nba], "2027-08-01").paying.monthly).toBe(0);
  });
});

describe("spendingByCategory", () => {
  it("totals each category for the month, largest first, with shares", () => {
    const rows = spendingByCategory(
      [
        sub({ category: "streaming", price: 15.49 }),
        sub({ category: "streaming", price: 9.99 }),
        sub({ category: "food_delivery", price: 9.99 }),
        sub({ category: "shopping", price: 120, billing_cycle: "yearly" }),
      ],
      TODAY,
    );
    expect(rows.map((r) => r.category)).toEqual([
      "streaming",
      "shopping",
      "food_delivery",
    ]);
    expect(rows[0]).toMatchObject({ label: "Streaming", icon: "📺" });
    expect(rows[0].monthly).toBeCloseTo(25.48, 10);
    expect(rows[1].monthly).toBe(10);
    const total = 25.48 + 10 + 9.99;
    expect(rows[0].share).toBeCloseTo(25.48 / total, 10);
    expect(rows.reduce((sum, r) => sum + r.share, 0)).toBeCloseTo(1, 10);
  });

  it("follows the totals rules: no trials, paused, cancelled or off-season", () => {
    const rows = spendingByCategory(
      [
        sub({ category: "music", price: 11.99 }),
        trial("2026-12-08", { category: "gaming" }),
        sub({ category: "cloud_storage", status: "paused" }),
        sub({ category: "shopping", status: "cancelled" }),
        sub({
          category: "sports",
          price: 90,
          billing_cycle: "seasonal",
          season_start_month: 10,
          season_end_month: 6,
        }),
      ],
      "2027-08-01", // NBA off-season; the trial ended Dec 8, so it counts now
    );
    expect(rows.map((r) => r.category)).toEqual(["gaming", "music"]);
  });

  it("is empty with nothing to count", () => {
    expect(spendingByCategory([], TODAY)).toEqual([]);
    expect(spendingByCategory([sub({ status: "cancelled" })], TODAY)).toEqual(
      [],
    );
  });

  it("keeps the fixed category order for ties", () => {
    const rows = spendingByCategory(
      [sub({ category: "music" }), sub({ category: "gaming" })],
      TODAY,
    );
    expect(rows.map((r) => r.category)).toEqual(["gaming", "music"]);
  });
});
