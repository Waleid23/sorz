import {
  addDays,
  daysBetween,
  renewalsBetween,
  type ISODate,
} from "@/lib/renewals";
import { isActive } from "./spending";
import type { Subscription } from "./types";

export type Charge = {
  sub: Subscription;
  /** The day it's charged. */
  date: ISODate;
  /** A free trial ending: this is its first charge. */
  trialEnds: boolean;
};

export type UpcomingCharge = Charge & {
  /** 0 = today, 1 = tomorrow, ... */
  daysAway: number;
};

/**
 * Every charge from `from` to `to` (both included), in date order, then by
 * name and label. Includes free trials (their end date is the first charge);
 * leaves out paused and cancelled subscriptions.
 */
export function chargesBetween(
  subs: Subscription[],
  from: ISODate,
  to: ISODate,
): Charge[] {
  return subs
    .filter(isActive)
    .flatMap((sub) =>
      renewalsBetween(sub, from, to).map((date) => ({
        sub,
        date,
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

/**
 * The next charge of each subscription, soonest first, at most `count` of
 * them: what's renewing soon, one tile per subscription. Looks a bit over a
 * year ahead, so yearly and seasonal plans are included.
 */
export function nextCharges(
  subs: Subscription[],
  today: ISODate,
  count: number,
): UpcomingCharge[] {
  const seen = new Set<string>();
  const result: UpcomingCharge[] = [];
  for (const charge of chargesBetween(subs, today, addDays(today, 400))) {
    if (seen.has(charge.sub.id)) continue;
    seen.add(charge.sub.id);
    result.push({ ...charge, daysAway: daysBetween(today, charge.date) });
    if (result.length === count) break;
  }
  return result;
}

/** Charges from today through `days` days from now (both included). */
export function upcomingCharges(
  subs: Subscription[],
  today: ISODate,
  days = 7,
): UpcomingCharge[] {
  return chargesBetween(subs, today, addDays(today, days)).map((charge) => ({
    ...charge,
    daysAway: daysBetween(today, charge.date),
  }));
}
