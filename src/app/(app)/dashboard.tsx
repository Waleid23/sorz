import Link from "next/link";
import { formatMoney } from "@/lib/format";
import { todayISO } from "@/lib/renewals";
import { MONTHS } from "@/lib/subscriptions/options";
import { listSubscriptions } from "@/lib/subscriptions/queries";
import { summarizeSpending } from "@/lib/subscriptions/spending";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The Home tab's spending overview. Reads the session and database: render inside <Suspense>. */
export async function Dashboard() {
  const subs = await listSubscriptions();
  if (subs === "error") {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
        Couldn&apos;t load your spending. Refresh the page to try again.
      </p>
    );
  }

  if (subs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
        <div>
          <p className="font-medium">Nothing to total yet</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Add the services you pay for to see your monthly and yearly
            spending.
          </p>
        </div>
        <Link
          href="/subs/new"
          className="flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          Add your first subscription
        </Link>
      </div>
    );
  }

  const today = todayISO();
  const monthName = MONTHS[Number(today.slice(5, 7)) - 1].label;
  const { paying, trials } = summarizeSpending(subs, today);

  return (
    <section
      aria-labelledby="spending-heading"
      className="rounded-2xl bg-indigo-600 p-5 text-white shadow-sm dark:bg-indigo-700"
    >
      <h2 id="spending-heading" className="text-sm font-medium text-indigo-100">
        Spending in {monthName}
      </h2>
      <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
        {formatMoney(paying.monthly)}
      </p>
      <p className="mt-1 text-sm text-indigo-100">
        <span className="font-semibold text-white tabular-nums">
          {formatMoney(paying.yearly)}
        </span>{" "}
        a year · {plural(paying.count, "subscription")}
      </p>
      {trials.count > 0 && (
        <p className="mt-4 rounded-xl bg-white/15 px-3 py-2 text-sm">
          +{formatMoney(trials.monthly)}/mo once your{" "}
          {trials.count === 1
            ? "free trial ends"
            : `${trials.count} free trials end`}
        </p>
      )}
    </section>
  );
}

/** Placeholder shown while the dashboard loads. */
export function DashboardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-36 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900"
    />
  );
}
