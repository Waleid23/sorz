import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import {
  firstDay,
  lastDay,
  monthGrid,
  monthOf,
  monthParam,
  parseMonthParam,
  shiftMonth,
} from "@/lib/calendar";
import { todayISO } from "@/lib/renewals";
import { MONTHS } from "@/lib/subscriptions/options";
import { listSubscriptions } from "@/lib/subscriptions/queries";
import { chargesBetween } from "@/lib/subscriptions/upcoming";
import { CalendarMonth, type DayCharge } from "./calendar-month";

export const metadata: Metadata = { title: "Calendar · Sorz" };

/** Loads the month's charges. Reads the URL and database, so it sits behind Suspense. */
async function CalendarView({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { month: param } = await searchParams;
  const subs = await listSubscriptions();
  if (subs === "error") {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
        Couldn&apos;t load your renewals. Refresh the page to try again.
      </p>
    );
  }

  const today = todayISO();
  const current = monthOf(today);
  const shown = parseMonthParam(param, current);
  const chargesByDay: Record<string, DayCharge[]> = {};
  for (const { sub, date, trialEnds } of chargesBetween(
    subs,
    firstDay(shown),
    lastDay(shown),
  )) {
    (chargesByDay[date] ??= []).push({
      id: sub.id,
      name: sub.name,
      label: sub.label,
      price: sub.price,
      currency: sub.currency,
      billing_cycle: sub.billing_cycle,
      trialEnds,
    });
  }
  const isCurrent =
    shown.year === current.year && shown.month === current.month;

  return (
    <CalendarMonth
      key={monthParam(shown)}
      title={`${MONTHS[shown.month - 1].label} ${shown.year}`}
      weeks={monthGrid(shown)}
      today={today}
      chargesByDay={chargesByDay}
      prevHref={`/calendar?month=${monthParam(shiftMonth(shown, -1))}`}
      nextHref={`/calendar?month=${monthParam(shiftMonth(shown, 1))}`}
      todayHref={isCurrent ? undefined : "/calendar"}
    />
  );
}

function CalendarSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="h-80 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
      <div className="h-24 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
    </div>
  );
}

export default function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  return (
    <>
      <PageHeader title="Calendar" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <Suspense fallback={<CalendarSkeleton />}>
          <CalendarView searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
