import { daysBetween, type ISODate } from "@/lib/renewals";
import { isActive } from "./spending";
import type { Subscription } from "./types";

export type TrialStatus = {
  sub: Subscription & { trial_end_date: ISODate };
  /** Days until the trial ends (its first charge): 0 = today, negative = already ended. */
  daysLeft: number;
  /** Ends within 3 days (today, tomorrow, or the day after). */
  endingSoon: boolean;
  /** The end date has passed without the trial being kept or cancelled. */
  ended: boolean;
};

/**
 * Active free trials that still need a decision, soonest end first: running
 * ones, and ones whose end date passed without being kept or cancelled.
 */
export function trialsNeedingAttention(
  subs: Subscription[],
  today: ISODate,
): TrialStatus[] {
  return subs
    .filter(
      (s): s is TrialStatus["sub"] =>
        isActive(s) && s.is_trial && s.trial_end_date !== null,
    )
    .map((sub) => {
      const daysLeft = daysBetween(today, sub.trial_end_date);
      return {
        sub,
        daysLeft,
        endingSoon: daysLeft >= 0 && daysLeft < 3,
        ended: daysLeft < 0,
      };
    })
    .sort(
      (a, b) =>
        a.daysLeft - b.daysLeft ||
        a.sub.name.localeCompare(b.sub.name) ||
        (a.sub.label ?? "").localeCompare(b.sub.label ?? ""),
    );
}
