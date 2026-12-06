/**
 * Renewal date math. Dates are "YYYY-MM-DD" strings (a calendar day, no
 * time or time zone), handled as plain year/month/day numbers so time zones
 * and daylight saving can't shift them.
 *
 * - monthly:  renews every month on the billing day.
 * - yearly:   renews every year on the billing date.
 * - seasonal: charged once per season (the saved price is the whole
 *             season), so it renews yearly on its billing date and never in
 *             the off-season.
 *
 * Every renewal is counted from the saved `next_billing_date` (the anchor),
 * not from the previous renewal, so a bill on the 31st goes Jan 31 → Feb 28
 * → Mar 31 instead of drifting to the 28th. When a month is too short, the
 * renewal falls on its last day (Feb 28, or Feb 29 in a leap year).
 *
 * The saved date is never rewritten; the next renewal is worked out from it
 * whenever it's needed.
 */

import type { BillingCycle } from "./costs";

/** A calendar day as "YYYY-MM-DD". */
export type ISODate = string;

export type Renewable = {
  billing_cycle: BillingCycle;
  /** The anchor: a known billing date. */
  next_billing_date: ISODate;
};

/** The time zone used for "today" until users can set their own. */
export const APP_TIME_ZONE = "America/Los_Angeles";

type Ymd = { year: number; month: number; day: number };

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Days in `month` (1-12) of `year`. */
export function daysInMonth(year: number, month: number): number {
  return [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][month - 1];
}

function parse(date: ISODate): Ymd {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (match) {
    const [year, month, day] = match.slice(1).map(Number);
    if (
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= daysInMonth(year, month)
    ) {
      return { year, month, day };
    }
  }
  throw new RangeError(`Not a real date (YYYY-MM-DD): ${date}`);
}

function format({ year, month, day }: Ymd): ISODate {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * `date` moved by `months` (may be negative). If the day doesn't exist in
 * the target month, uses that month's last day: Jan 31 + 1 → Feb 28.
 */
export function addMonths(date: ISODate, months: number): ISODate {
  const { year, month, day } = parse(date);
  const index = year * 12 + (month - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return format({ year: y, month: m, day: Math.min(day, daysInMonth(y, m)) });
}

/** `date` moved by `days` (may be negative). */
export function addDays(date: ISODate, days: number): ISODate {
  const { year, month, day } = parse(date);
  const moved = new Date(Date.UTC(year, month - 1, day + days));
  return format({
    year: moved.getUTCFullYear(),
    month: moved.getUTCMonth() + 1,
    day: moved.getUTCDate(),
  });
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: ISODate, to: ISODate): number {
  const a = parse(from);
  const b = parse(to);
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) -
      Date.UTC(a.year, a.month - 1, a.day)) /
      86_400_000,
  );
}

/** Today's date in `timeZone` (default: the app's), e.g. "2026-12-06". */
export function todayISO(
  now: Date = new Date(),
  timeZone: string = APP_TIME_ZONE,
): ISODate {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Months between renewals. */
function stepMonths(cycle: BillingCycle): number {
  return cycle === "monthly" ? 1 : 12;
}

/** The k-th renewal after the anchor (k = 0 is the anchor itself). */
function renewalAt(sub: Renewable, k: number): ISODate {
  return addMonths(sub.next_billing_date, k * stepMonths(sub.billing_cycle));
}

/** Index of the first renewal on or after `date` (never before the anchor). */
function firstIndexOnOrAfter(sub: Renewable, date: ISODate): number {
  const anchor = parse(sub.next_billing_date);
  const target = parse(date);
  const monthsApart =
    (target.year - anchor.year) * 12 + (target.month - anchor.month);
  let k = Math.max(0, Math.floor(monthsApart / stepMonths(sub.billing_cycle)));
  while (renewalAt(sub, k) < date) k++;
  return k;
}

/**
 * The next renewal on or after `today` (a renewal due today counts). If the
 * saved date is still ahead, that's the next renewal.
 */
export function nextRenewal(sub: Renewable, today: ISODate): ISODate {
  return renewalAt(sub, firstIndexOnOrAfter(sub, today));
}

/**
 * Every renewal from `from` to `to`, both included, in order. Nothing
 * before the saved date is returned (earlier charges aren't known).
 */
export function renewalsBetween(
  sub: Renewable,
  from: ISODate,
  to: ISODate,
): ISODate[] {
  parse(to); // validate
  const dates: ISODate[] = [];
  for (let k = firstIndexOnOrAfter(sub, from); ; k++) {
    const date = renewalAt(sub, k);
    if (date > to) return dates;
    dates.push(date);
  }
}
