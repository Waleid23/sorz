import { describe, expect, it } from "vitest";
import type { Subscription } from "./types";
import { upcomingCharges } from "./upcoming";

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
const summary = (subs: Subscription[], today = TODAY) =>
  upcomingCharges(subs, today).map((c) => [
    c.sub.name + (c.sub.label ? ` (${c.sub.label})` : ""),
    c.date,
    c.daysAway,
    c.trialEnds,
  ]);

describe("upcomingCharges", () => {
  it("includes today through 7 days out, soonest first", () => {
    expect(
      summary([
        sub({ name: "Week out", next_billing_date: "2026-12-13" }),
        sub({ name: "Too far", next_billing_date: "2026-12-14" }),
        sub({ name: "Today", next_billing_date: "2026-12-06" }),
        sub({ name: "Tomorrow", next_billing_date: "2026-12-07" }),
      ]),
    ).toEqual([
      ["Today", "2026-12-06", 0, false],
      ["Tomorrow", "2026-12-07", 1, false],
      ["Week out", "2026-12-13", 7, false],
    ]);
  });

  it("uses the real next renewal when the saved date is past", () => {
    // Saved Nov 8: renews Dec 8. Yearly from last Dec 9: renews Dec 9.
    expect(
      summary([
        sub({ name: "Netflix", next_billing_date: "2026-11-08" }),
        sub({
          name: "Prime",
          billing_cycle: "yearly",
          next_billing_date: "2025-12-09",
        }),
      ]),
    ).toEqual([
      ["Netflix", "2026-12-08", 2, false],
      ["Prime", "2026-12-09", 3, false],
    ]);
  });

  it("marks a free trial's end as its first charge", () => {
    const trial = sub({
      name: "Xbox Game Pass",
      is_trial: true,
      trial_end_date: "2026-12-08",
      next_billing_date: "2026-12-08",
    });
    expect(summary([trial])).toEqual([
      ["Xbox Game Pass", "2026-12-08", 2, true],
    ]);
    // A month after the trial ended, it's an ordinary renewal.
    expect(summary([trial], "2027-01-05")).toEqual([
      ["Xbox Game Pass", "2027-01-08", 3, false],
    ]);
  });

  it("leaves out paused and cancelled subscriptions", () => {
    expect(
      summary([
        sub({
          name: "Paused",
          status: "paused",
          next_billing_date: "2026-12-07",
        }),
        sub({
          name: "Gone",
          status: "cancelled",
          next_billing_date: "2026-12-07",
        }),
      ]),
    ).toEqual([]);
  });

  it("orders same-day charges by name, then label (several Twitch subs)", () => {
    expect(
      summary([
        sub({ name: "Twitch", label: "b", next_billing_date: "2026-12-09" }),
        sub({ name: "Twitch", label: "a", next_billing_date: "2026-12-09" }),
        sub({ name: "Hulu", next_billing_date: "2026-12-09" }),
      ]),
    ).toEqual([
      ["Hulu", "2026-12-09", 3, false],
      ["Twitch (a)", "2026-12-09", 3, false],
      ["Twitch (b)", "2026-12-09", 3, false],
    ]);
  });

  it("crosses the month and year end, including a 31st bill in a short month", () => {
    expect(
      summary(
        [
          sub({ name: "New Year", next_billing_date: "2026-12-02" }),
          sub({ name: "Thirty-first", next_billing_date: "2026-12-31" }),
        ],
        "2026-12-30",
      ),
    ).toEqual([
      ["Thirty-first", "2026-12-31", 1, false],
      ["New Year", "2027-01-02", 3, false],
    ]);
    expect(
      summary(
        [sub({ name: "Feb", next_billing_date: "2027-01-31" })],
        "2027-02-25",
      ),
    ).toEqual([["Feb", "2027-02-28", 3, false]]);
  });

  it("only shows a seasonal plan in the week it's charged", () => {
    const nba = sub({
      name: "NBA League Pass",
      price: 109.99,
      billing_cycle: "seasonal",
      season_start_month: 10,
      season_end_month: 6,
      next_billing_date: "2027-10-01",
    });
    expect(summary([nba])).toEqual([]);
    expect(summary([nba], "2027-09-28")).toEqual([
      ["NBA League Pass", "2027-10-01", 3, false],
    ]);
  });
});
