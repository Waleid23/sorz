"use client";

import Link from "next/link";
import { useState } from "react";
import { cycleSuffix, formatMoney } from "@/lib/format";
import type { BillingCycle } from "@/lib/costs";

export type DayCharge = {
  id: string;
  name: string;
  label: string | null;
  price: number;
  currency: string;
  billing_cycle: BillingCycle;
  trialEnds: boolean;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const longDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const arrowClass =
  "flex size-11 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-zinc-300 dark:hover:bg-zinc-800";

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
    </svg>
  );
}

/**
 * A month grid with dots on renewal days; tapping a day lists what renews.
 * Day selection is local state, so it's instant. Key it by month so the
 * selection resets when the month changes.
 */
export function CalendarMonth({
  title,
  weeks,
  today,
  chargesByDay,
  prevHref,
  nextHref,
  todayHref,
}: {
  title: string;
  weeks: (string | null)[][];
  today: string;
  chargesByDay: Record<string, DayCharge[]>;
  prevHref: string;
  nextHref: string;
  /** Set when viewing a month other than the current one. */
  todayHref?: string;
}) {
  const days = weeks.flat().filter((d): d is string => d !== null);
  const [selected, setSelected] = useState<string | null>(
    days.includes(today)
      ? today
      : (days.find((d) => chargesByDay[d]?.length) ?? null),
  );
  const total = days.reduce((n, d) => n + (chargesByDay[d]?.length ?? 0), 0);
  const selectedCharges = selected ? (chargesByDay[selected] ?? []) : [];

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-labelledby="month-heading"
        className="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="mb-2 flex items-center justify-between">
          <Link
            href={prevHref}
            aria-label="Previous month"
            className={arrowClass}
          >
            <Arrow direction="left" />
          </Link>
          <div className="text-center">
            <h2 id="month-heading" className="font-semibold">
              {title}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {total === 0 ? "No renewals" : plural(total, "renewal")}
              {todayHref && (
                <>
                  {" · "}
                  <Link
                    href={todayHref}
                    className="font-medium text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-400"
                  >
                    Back to today
                  </Link>
                </>
              )}
            </p>
          </div>
          <Link href={nextHref} aria-label="Next month" className={arrowClass}>
            <Arrow direction="right" />
          </Link>
        </div>

        <div
          aria-hidden="true"
          className="grid grid-cols-7 pb-1 text-center text-xs font-medium text-zinc-500 dark:text-zinc-400"
        >
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {weeks.flat().map((date, i) => {
            if (!date) return <span key={`pad-${i}`} />;
            const charges = chargesByDay[date] ?? [];
            const isToday = date === today;
            const isSelected = date === selected;
            const isPast = date < today;
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                aria-pressed={isSelected}
                aria-label={`${longDate(date)}${isToday ? ", today" : ""}: ${
                  charges.length === 0
                    ? "no renewals"
                    : plural(charges.length, "renewal")
                }`}
                className={`mx-auto flex h-12 w-full max-w-12 flex-col items-center justify-center gap-1 rounded-xl text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                  isSelected
                    ? "bg-indigo-600 font-semibold text-white dark:bg-indigo-500"
                    : `hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                        isToday
                          ? "font-semibold text-indigo-700 ring-2 ring-indigo-600 ring-inset dark:text-indigo-300 dark:ring-indigo-400"
                          : isPast
                            ? "text-zinc-400 dark:text-zinc-500"
                            : ""
                      }`
                }`}
              >
                {Number(date.slice(8))}
                <span className="flex h-1.5 items-center gap-0.5">
                  {charges.slice(0, 3).map((c, j) => (
                    <span
                      key={j}
                      className={`size-1.5 rounded-full ${
                        isSelected
                          ? "bg-white"
                          : c.trialEnds
                            ? "bg-amber-500"
                            : "bg-indigo-600 dark:bg-indigo-400"
                      }`}
                    />
                  ))}
                  {charges.length > 3 && (
                    <span className="text-[0.6rem] leading-none font-bold">
                      +
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-live="polite"
        aria-labelledby="day-heading"
        className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
      >
        {selected === null ? (
          <p
            id="day-heading"
            className="p-4 text-sm text-zinc-500 dark:text-zinc-400"
          >
            Tap a day to see what renews.
          </p>
        ) : (
          <>
            <h2 id="day-heading" className="px-4 pt-4 font-semibold">
              {longDate(selected)}
            </h2>
            {selectedCharges.length === 0 ? (
              <p className="px-4 pt-1 pb-4 text-sm text-zinc-500 dark:text-zinc-400">
                Nothing renews this day.
              </p>
            ) : (
              <ul className="mt-1 divide-y divide-zinc-200 pb-1 dark:divide-zinc-800">
                {selectedCharges.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/subs/${c.id}`}
                      className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 active:bg-zinc-100 dark:hover:bg-zinc-800/50 dark:active:bg-zinc-800"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          {c.name}
                          {c.label && (
                            <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">
                              {c.label}
                            </span>
                          )}
                        </p>
                        <p
                          className={`text-sm ${
                            c.trialEnds
                              ? "font-medium text-amber-700 dark:text-amber-300"
                              : "text-zinc-500 dark:text-zinc-400"
                          }`}
                        >
                          {c.trialEnds ? "Free trial ends" : "Renews"}
                        </p>
                      </div>
                      <p className="shrink-0 text-right font-semibold tabular-nums">
                        {formatMoney(c.price, c.currency)}
                        <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                          {cycleSuffix(c.billing_cycle)}
                        </span>
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
