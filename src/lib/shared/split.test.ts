import { describe, expect, it } from "vitest";
import { toMonthly } from "@/lib/costs";
import type { Subscription } from "@/lib/subscriptions/types";
import {
  isPaid,
  paidThroughDate,
  splitPlan,
  whoOwesYou,
  withYourShare,
  type PlanMember,
  type SharedPlan,
} from "./split";

let nextId = 0;
function sub(overrides: Partial<Subscription> = {}): Subscription {
  return {
    id: `s${nextId++}`,
    name: "Crunchyroll",
    label: null,
    category: "streaming",
    price: 11.99,
    currency: "USD",
    billing_cycle: "monthly",
    season_start_month: null,
    season_end_month: null,
    next_billing_date: "2026-12-15",
    is_trial: false,
    trial_end_date: null,
    status: "active",
    ...overrides,
  };
}

function member(overrides: Partial<PlanMember> = {}): PlanMember {
  return {
    id: `m${nextId++}`,
    name: "Jordan",
    share_amount: null,
    status: "owes",
    paid_through_date: null,
    ...overrides,
  };
}

function plan(
  s: Subscription,
  members: PlanMember[],
  split_type: SharedPlan["split_type"] = "equal",
): SharedPlan {
  return { id: `p${nextId++}`, subscription_id: s.id, split_type, members };
}

const TODAY = "2026-12-08";

const sumCents = (amounts: number[]) =>
  amounts.reduce((total, a) => total + Math.round(a * 100), 0);

describe("splitPlan", () => {
  it("splits evenly between you and the members", () => {
    const split = splitPlan(12, {
      split_type: "equal",
      members: [member(), member()],
    });
    expect(split.yours).toBe(4);
    expect(split.members.map((m) => m.share)).toEqual([4, 4]);
  });

  it("gives you the leftover pennies so the parts add up to the price", () => {
    const split = splitPlan(11.99, {
      split_type: "equal",
      members: [member(), member()],
    });
    expect(split.members.map((m) => m.share)).toEqual([3.99, 3.99]);
    expect(split.yours).toBe(4.01);
  });

  it.each([
    [9.99, 1],
    [15.49, 3],
    [0.05, 4],
    [109.99, 6],
    [0.1, 2],
  ])("always adds up to the price exactly (%d with %d members)", (price, n) => {
    const split = splitPlan(price, {
      split_type: "equal",
      members: Array.from({ length: n }, () => member()),
    });
    expect(sumCents([split.yours, ...split.members.map((m) => m.share)])).toBe(
      Math.round(price * 100),
    );
    for (const { share } of split.members)
      expect(share).toBeLessThanOrEqual(split.yours);
  });

  it("with no members, you pay it all", () => {
    expect(splitPlan(11.99, { split_type: "equal", members: [] }).yours).toBe(
      11.99,
    );
  });

  it("custom: members pay their amounts and you pay the rest", () => {
    const split = splitPlan(22.99, {
      split_type: "custom",
      members: [member({ share_amount: 5 }), member({ share_amount: 7.5 })],
    });
    expect(split.members.map((m) => m.share)).toEqual([5, 7.5]);
    expect(split.yours).toBe(10.49);
  });

  it("custom: a missing amount counts as 0", () => {
    const split = splitPlan(10, { split_type: "custom", members: [member()] });
    expect(split.members[0].share).toBe(0);
    expect(split.yours).toBe(10);
  });

  it("custom: your part never goes below 0", () => {
    const split = splitPlan(10, {
      split_type: "custom",
      members: [member({ share_amount: 8 }), member({ share_amount: 8 })],
    });
    expect(split.yours).toBe(0);
  });

  it("custom: avoids floating-point leftovers", () => {
    const split = splitPlan(0.3, {
      split_type: "custom",
      members: [member({ share_amount: 0.1 }), member({ share_amount: 0.1 })],
    });
    expect(split.yours).toBe(0.1);
  });
});

describe("isPaid", () => {
  it("is paid until the paid-through date, then owes again", () => {
    const m = member({ status: "paid", paid_through_date: "2026-12-15" });
    expect(isPaid(m, "2026-12-08")).toBe(true);
    expect(isPaid(m, "2026-12-14")).toBe(true);
    expect(isPaid(m, "2026-12-15")).toBe(false);
  });

  it("owes when marked as owing, whatever the date", () => {
    expect(
      isPaid(
        member({ status: "owes", paid_through_date: "2027-01-01" }),
        TODAY,
      ),
    ).toBe(false);
  });

  it("paid with no date stays paid", () => {
    expect(isPaid(member({ status: "paid" }), TODAY)).toBe(true);
  });
});

describe("paidThroughDate", () => {
  it("is the next charge", () => {
    expect(
      paidThroughDate(
        { billing_cycle: "monthly", next_billing_date: "2026-12-15" },
        TODAY,
      ),
    ).toBe("2026-12-15");
  });

  it("paying on a renewal day covers until the renewal after", () => {
    expect(
      paidThroughDate(
        { billing_cycle: "monthly", next_billing_date: "2026-12-08" },
        TODAY,
      ),
    ).toBe("2027-01-08");
  });

  it("rolls forward from an old billing date", () => {
    expect(
      paidThroughDate(
        { billing_cycle: "monthly", next_billing_date: "2026-01-31" },
        "2027-02-10",
      ),
    ).toBe("2027-02-28");
  });

  it("handles leap years on yearly plans", () => {
    expect(
      paidThroughDate(
        { billing_cycle: "yearly", next_billing_date: "2024-02-29" },
        "2027-12-01",
      ),
    ).toBe("2028-02-29");
  });

  it("seasonal plans renew yearly", () => {
    expect(
      paidThroughDate(
        { billing_cycle: "seasonal", next_billing_date: "2026-10-01" },
        TODAY,
      ),
    ).toBe("2027-10-01");
  });
});

describe("whoOwesYou", () => {
  it("lists unpaid members, biggest first, with a total", () => {
    const crunchy = sub();
    const spotify = sub({ name: "Spotify", price: 16.99 });
    const jordan = member({ name: "Jordan" });
    const sam = member({
      name: "Sam",
      status: "paid",
      paid_through_date: "2026-12-15",
    });
    const alex = member({ name: "Alex", share_amount: 8 });
    const { debts, total } = whoOwesYou(
      [crunchy, spotify],
      [plan(crunchy, [jordan, sam]), plan(spotify, [alex], "custom")],
      TODAY,
    );
    expect(debts.map((d) => [d.member.name, d.sub.name, d.amount])).toEqual([
      ["Alex", "Spotify", 8],
      ["Jordan", "Crunchyroll", 3.99],
    ]);
    expect(total).toBe(11.99);
  });

  it("counts someone again once their paid period is over", () => {
    const s = sub();
    const sam = member({ status: "paid", paid_through_date: "2026-12-08" });
    expect(whoOwesYou([s], [plan(s, [sam])], TODAY).total).toBe(5.99);
  });

  it("skips paused and cancelled plans and free trials before the first charge", () => {
    const paused = sub({ status: "paused" });
    const cancelled = sub({ status: "cancelled" });
    const trial = sub({
      is_trial: true,
      trial_end_date: "2026-12-20",
      next_billing_date: "2026-12-20",
    });
    const plans = [paused, cancelled, trial].map((s) => plan(s, [member()]));
    expect(whoOwesYou([paused, cancelled, trial], plans, TODAY)).toEqual({
      debts: [],
      total: 0,
    });
  });

  it("skips members whose share is $0", () => {
    const s = sub();
    expect(
      whoOwesYou([s], [plan(s, [member({ share_amount: 0 })], "custom")], TODAY)
        .debts,
    ).toEqual([]);
  });

  it("adds totals in cents", () => {
    const a = sub({ price: 0.2 });
    const b = sub({ price: 0.2 });
    const plans = [
      plan(a, [member({ share_amount: 0.1 })], "custom"),
      plan(b, [member({ share_amount: 0.2 })], "custom"),
    ];
    expect(whoOwesYou([a, b], plans, TODAY).total).toBe(0.3);
  });
});

describe("withYourShare", () => {
  it("replaces a shared subscription's price with your part", () => {
    const shared = sub();
    const solo = sub({ name: "Netflix", price: 15.49 });
    const result = withYourShare(
      [shared, solo],
      [plan(shared, [member(), member()])],
    );
    expect(result.map((s) => s.price)).toEqual([4.01, 15.49]);
    expect(shared.price).toBe(11.99); // doesn't change the original
  });

  it("works with the normal totals, including seasonal plans", () => {
    const nba = sub({
      price: 109.99,
      billing_cycle: "seasonal",
      season_start_month: 10,
      season_end_month: 6,
      next_billing_date: "2026-10-01",
    });
    const [mine] = withYourShare(
      [nba],
      [plan(nba, [member({ share_amount: 54.99 })], "custom")],
    );
    expect(mine.price).toBe(55);
    expect(toMonthly(mine, 12)).toBeCloseTo(55 / 9);
  });
});
