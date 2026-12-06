import { toMonthly } from "@/lib/costs";
import { nextRenewal, type ISODate } from "@/lib/renewals";
import { CATEGORIES, type Category } from "./options";
import { countsTowardTotals, isActive } from "./spending";
import type { Subscription } from "./types";

/** A subscription with its real next renewal worked out (the saved date may be in the past). */
export type ListedSubscription = Subscription & { renews_on: ISODate };

export type CategoryGroup = {
  category: Category;
  label: string;
  icon: string;
  subscriptions: ListedSubscription[];
  /** What this group costs this month (active, not counting free trials). */
  monthlyTotal: number;
};

/**
 * Groups subscriptions by category, in the fixed CATEGORIES order, skipping
 * empty categories. Inside a group: active first, then soonest renewal, then
 * name and label (so several Twitch subs sit together in a stable order).
 * `today` sets each sub's next renewal and the month used for totals.
 */
export function groupByCategory(
  subs: Subscription[],
  today: ISODate,
): CategoryGroup[] {
  const month = Number(today.slice(5, 7));
  const listed = subs.map((s) => ({ ...s, renews_on: nextRenewal(s, today) }));
  return CATEGORIES.map(({ value, label, icon }) => {
    const subscriptions = listed
      .filter((s) => s.category === value)
      .sort(
        (a, b) =>
          Number(isActive(b)) - Number(isActive(a)) ||
          a.renews_on.localeCompare(b.renews_on) ||
          a.name.localeCompare(b.name) ||
          (a.label ?? "").localeCompare(b.label ?? ""),
      );
    const monthlyTotal = subscriptions
      .filter((s) => countsTowardTotals(s, today))
      .reduce((total, s) => total + toMonthly(s, month), 0);
    return { category: value, label, icon, subscriptions, monthlyTotal };
  }).filter((g) => g.subscriptions.length > 0);
}
