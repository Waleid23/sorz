import {
  addDays,
  daysBetween,
  renewalsBetween,
  type ISODate,
} from "@/lib/renewals";
import { isActive } from "./spending";
import type { Subscription } from "./types";

export type UpcomingCharge = {
  sub: Subscription;
  /** The day it's charged. */
  date: ISODate;
  /** 0 = today, 1 = tomorrow, ... */
  daysAway: number;
  /** A free trial ending: this is its first charge. */
  trialEnds: boolean;
};

/**
 * Charges from today through `days` days from now (both included), soonest
 * first, then by name and label. Includes free trials (their end date is the
 * first charge); leaves out paused and cancelled subscriptions.
 */
export function upcomingCharges(
  subs: Subscription[],
  today: ISODate,
  days = 7,
): UpcomingCharge[] {
  const end = addDays(today, days);
  return subs
    .filter(isActive)
    .flatMap((sub) =>
      renewalsBetween(sub, today, end).map((date) => ({
        sub,
        date,
        daysAway: daysBetween(today, date),
        trialEnds: sub.is_trial && sub.trial_end_date === date,
      })),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.sub.name.localeCompare(b.sub.name) ||
        (a.sub.label ?? "").localeCompare(b.sub.label ?? ""),
    );
}
