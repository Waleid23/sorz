/**
 * Shared-plan money math: who pays what, who has paid, and who still owes.
 *
 * You (the plan's owner) pay the service and your friends pay you back.
 * Amounts are per billing period (the subscription's price is per month,
 * year or season), worked out in whole cents so they always add up to the
 * price exactly.
 *
 * - equal:  the price is split between you and every member. Friends' shares
 *           are rounded down to the cent and you cover the leftover pennies
 *           ($11.99 three ways: friends $3.99 each, you $4.01).
 * - custom: each member's `share_amount` is what they pay; you pay the rest.
 *
 * "Paid" lasts until the next charge: marking someone paid records the
 * subscription's next renewal as `paid_through_date`, and from that day on
 * they owe again.
 */

import { addDays, nextRenewal, type ISODate, type Renewable } from "@/lib/renewals";
import { countsTowardTotals } from "@/lib/subscriptions/spending";
import type { Subscription } from "@/lib/subscriptions/types";

export type SplitType = "equal" | "custom";

/** A plan_members row (see supabase/migrations). */
export type PlanMember = {
  id: string;
  name: string;
  /** What they pay on a custom split; unused on an equal split. */
  share_amount: number | null;
  status: "paid" | "owes";
  /** YYYY-MM-DD: paid up to (not including) this day. */
  paid_through_date: ISODate | null;
};

/** A shared_plans row with its members. */
export type SharedPlan = {
  id: string;
  subscription_id: string;
  split_type: SplitType;
  members: PlanMember[];
};

export type Split = {
  /** Your part of the price. */
  yours: number;
  /** Each member's part, in the members' order. */
  members: { member: PlanMember; share: number }[];
};

const toCents = (amount: number) => Math.round(amount * 100);
const fromCents = (cents: number) => cents / 100;

/** Splits one period's `price` between you and the plan's members. */
export function splitPlan(
  price: number,
  plan: Pick<SharedPlan, "split_type" | "members">,
): Split {
  const priceCents = toCents(price);
  const shares =
    plan.split_type === "equal"
      ? plan.members.map(() =>
          Math.floor(priceCents / (plan.members.length + 1)),
        )
      : plan.members.map((m) => toCents(m.share_amount ?? 0));
  const theirs = shares.reduce((sum, cents) => sum + cents, 0);
  return {
    yours: fromCents(Math.max(0, priceCents - theirs)),
    members: plan.members.map((member, i) => ({
      member,
      share: fromCents(shares[i]),
    })),
  };
}

/** Whether `member` has paid for the current period on `today`. */
export function isPaid(
  member: Pick<PlanMember, "status" | "paid_through_date">,
  today: ISODate,
): boolean {
  return (
    member.status === "paid" &&
    (member.paid_through_date === null || today < member.paid_through_date)
  );
}

/**
 * The `paid_through_date` to save when someone pays on `today`: the next
 * charge after today. Paying on a renewal day covers the period that just
 * started, so it lasts until the renewal after.
 */
export function paidThroughDate(sub: Renewable, today: ISODate): ISODate {
  return nextRenewal(sub, addDays(today, 1));
}

export type Debt = {
  sub: Subscription;
  member: PlanMember;
  amount: number;
};

/**
 * Everyone who owes you on `today`, biggest amount first. Only plans that
 * are being charged count: not paused or cancelled ones, and not free
 * trials before their first charge.
 */
export function whoOwesYou(
  subs: Subscription[],
  plans: SharedPlan[],
  today: ISODate,
): { debts: Debt[]; total: number } {
  const byId = new Map(subs.map((s) => [s.id, s]));
  const debts: Debt[] = [];
  for (const plan of plans) {
    const sub = byId.get(plan.subscription_id);
    if (!sub || !countsTowardTotals(sub, today)) continue;
    for (const { member, share } of splitPlan(sub.price, plan).members) {
      if (share > 0 && !isPaid(member, today)) {
        debts.push({ sub, member, amount: share });
      }
    }
  }
  debts.sort((a, b) => b.amount - a.amount);
  const total = fromCents(
    debts.reduce((sum, d) => sum + toCents(d.amount), 0),
  );
  return { debts, total };
}

/**
 * `subs` with each shared subscription's price replaced by your share, so
 * the usual totals (toMonthly / toYearly) count only what you pay.
 */
export function withYourShare(
  subs: Subscription[],
  plans: SharedPlan[],
): Subscription[] {
  const byId = new Map(plans.map((p) => [p.subscription_id, p]));
  return subs.map((sub) => {
    const plan = byId.get(sub.id);
    return plan ? { ...sub, price: splitPlan(sub.price, plan).yours } : sub;
  });
}
