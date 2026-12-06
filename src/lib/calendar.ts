import { daysInMonth, type ISODate } from "./renewals";

/** A calendar month, e.g. { year: 2026, month: 12 }. */
export type YearMonth = { year: number; month: number };

const pad = (n: number) => String(n).padStart(2, "0");

export const firstDay = ({ year, month }: YearMonth): ISODate =>
  `${year}-${pad(month)}-01`;

export const lastDay = ({ year, month }: YearMonth): ISODate =>
  `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`;

/** The month a date is in. */
export const monthOf = (date: ISODate): YearMonth => ({
  year: Number(date.slice(0, 4)),
  month: Number(date.slice(5, 7)),
});

/** "2026-12" for links. */
export const monthParam = ({ year, month }: YearMonth) =>
  `${year}-${pad(month)}`;

/** Reads "?month=2027-01"; anything missing or invalid falls back to `fallback`. */
export function parseMonthParam(
  value: string | string[] | undefined,
  fallback: YearMonth,
): YearMonth {
  const match =
    typeof value === "string" ? /^(\d{4})-(\d{2})$/.exec(value) : null;
  if (!match) return fallback;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12 || year < 2000 || year > 2100) return fallback;
  return { year, month };
}

/** The month `by` months away (may be negative). */
export function shiftMonth({ year, month }: YearMonth, by: number): YearMonth {
  const index = year * 12 + (month - 1) + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/**
 * The month as weeks, Sunday first. Each week has 7 slots: a date, or null
 * for days outside the month. Only as many weeks as the month needs (4-6).
 */
export function monthGrid({ year, month }: YearMonth): (ISODate | null)[][] {
  const startWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = daysInMonth(year, month);
  const slots: (ISODate | null)[] = [
    ...Array<null>(startWeekday).fill(null),
    ...Array.from(
      { length: days },
      (_, i) => `${year}-${pad(month)}-${pad(i + 1)}`,
    ),
  ];
  while (slots.length % 7 !== 0) slots.push(null);
  const weeks: (ISODate | null)[][] = [];
  for (let i = 0; i < slots.length; i += 7) weeks.push(slots.slice(i, i + 7));
  return weeks;
}
