import { describe, expect, it } from "vitest";
import { trialsNeedingAttention } from "./trials";
import type { Subscription } from "./types";

let nextId = 0;
function trial(
  name: string,
  trial_end_date: string,
  more: Partial<Subscription> = {},
): Subscription {
  return {
    id: String(nextId++),
    name,
    label: null,
    category: "gaming",
    price: 19.99,
    currency: "USD",
    billing_cycle: "monthly",
    season_start_month: null,
    season_end_month: null,
    next_billing_date: trial_end_date,
    is_trial: true,
    trial_end_date,
    status: "active",
    ...more,
  };
}

const TODAY = "2026-12-06";
const summary = (subs: Subscription[], today = TODAY) =>
  trialsNeedingAttention(subs, today).map((t) => [
    t.sub.name,
    t.daysLeft,
    t.endingSoon,
    t.ended,
  ]);

describe("trialsNeedingAttention", () => {
  it("counts days left and flags trials ending in under 3 days", () => {
    expect(
      summary([
        trial("Nine days", "2026-12-15"),
        trial("Three days", "2026-12-09"),
        trial("Two days", "2026-12-08"),
        trial("Tomorrow", "2026-12-07"),
        trial("Today", "2026-12-06"),
      ]),
    ).toEqual([
      ["Today", 0, true, false],
      ["Tomorrow", 1, true, false],
      ["Two days", 2, true, false],
      ["Three days", 3, false, false],
      ["Nine days", 9, false, false],
    ]);
  });

  it("keeps ended trials that were never kept or cancelled, first", () => {
    expect(
      summary([trial("Soon", "2026-12-10"), trial("Forgotten", "2026-11-28")]),
    ).toEqual([
      ["Forgotten", -8, false, true],
      ["Soon", 4, false, false],
    ]);
  });

  it("counts across month ends and leap days", () => {
    expect(summary([trial("Leap", "2028-03-01")], "2028-02-28")).toEqual([
      ["Leap", 2, true, false],
    ]);
    expect(summary([trial("No leap", "2027-03-01")], "2027-02-27")).toEqual([
      ["No leap", 2, true, false],
    ]);
  });

  it("leaves out non-trials and cancelled or paused trials", () => {
    expect(
      summary([
        trial("Kept", "2026-12-08", { is_trial: false, trial_end_date: null }),
        trial("Cancelled", "2026-12-08", { status: "cancelled" }),
        trial("Paused", "2026-12-08", { status: "paused" }),
      ]),
    ).toEqual([]);
  });
});
