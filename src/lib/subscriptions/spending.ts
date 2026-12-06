import { toMonthly, toYearly } from "@/lib/costs";
import type { ISODate } from "@/lib/renewals";
import { CATEGORIES, type Category } from "./options";
import type { Subscription } from "./types";

type Countable = Pick<Subscription, "status" | "is_trial" | "trial_end_date">;

/** Paused and cancelled subscriptions are listed but never counted. */
export const isActive = (sub: Countable) => sub.status === "active";

/**
 * Still in a free trial on `today`. The trial end date is the first charge,
 * so from that day on it counts as paid (unless it gets marked cancelled).
 */
export const inTrial = (sub: Countable, today: ISODate) =>
  isActive(sub) &&
  sub.is_trial &&
  sub.trial_end_date !== null &&
  today < sub.trial_end_date;

/** Whether a subscription counts toward spending totals on `today`. */
export const countsTowardTotals = (sub: Countable, today: ISODate) =>
  isActive(sub) && !inTrial(sub, today);

export type Totals = { monthly: number; yearly: number; count: number };

export type SpendingSummary = {
  /** What's being paid: active subscriptions, not counting free trials. */
  paying: Totals;
  /** What free trials would add once they turn paid. */
  trials: Totals;
};

function total(subs: Subscription[], month: number): Totals {
  return {
    monthly: subs.reduce((sum, s) => sum + toMonthly(s, month), 0),
    yearly: subs.reduce((sum, s) => sum + toYearly(s), 0),
    count: subs.length,
  };
}

/**
 * Monthly and yearly spending on `today`, through `toMonthly` / `toYearly`.
 * The monthly figure is for `today`'s month, so seasonal plans count only in
 * season. Amounts aren't rounded.
 */
export function summarizeSpending(
  subs: Subscription[],
  today: ISODate,
): SpendingSummary {
  const month = Number(today.slice(5, 7));
  return {
    paying: total(
      subs.filter((s) => countsTowardTotals(s, today)),
      month,
    ),
    trials: total(
      subs.filter((s) => inTrial(s, today)),
      month,
    ),
  };
}

export type CategorySpending = {
  category: Category;
  label: string;
  icon: string;
  /** What this category costs in `today`'s month. */
  monthly: number;
  /** Share of the month's total, 0-1. */
  share: number;
};

/**
 * This month's spending per category, largest first (ties keep the fixed
 * category order). Same rules as the totals: active subs only, free trials
 * left out until charged, seasonal plans only in season. Categories that
 * cost nothing this month are left out.
 */
export function spendingByCategory(
  subs: Subscription[],
  today: ISODate,
): CategorySpending[] {
  const month = Number(today.slice(5, 7));
  const counted = subs.filter((s) => countsTowardTotals(s, today));
  const rows = CATEGORIES.map(({ value, label, icon }) => ({
    category: value,
    label,
    icon,
    monthly: counted
      .filter((s) => s.category === value)
      .reduce((sum, s) => sum + toMonthly(s, month), 0),
  })).filter((row) => row.monthly > 0);
  const total = rows.reduce((sum, row) => sum + row.monthly, 0);
  return rows
    .map((row) => ({ ...row, share: row.monthly / total }))
    .sort((a, b) => b.monthly - a.monthly);
}
