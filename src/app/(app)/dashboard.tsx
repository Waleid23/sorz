import Link from "next/link";
import {
  cycleSuffix,
  formatMoney,
  formatShortDate,
  formatWhen,
} from "@/lib/format";
import { todayISO } from "@/lib/renewals";
import { listSharedPlans } from "@/lib/shared/queries";
import { whoOwesYou, withYourShare } from "@/lib/shared/split";
import { MONTHS } from "@/lib/subscriptions/options";
import { listSubscriptions } from "@/lib/subscriptions/queries";
import {
  spendingByCategory,
  summarizeSpending,
  type CategorySpending,
} from "@/lib/subscriptions/spending";
import {
  trialsNeedingAttention,
  type TrialStatus,
} from "@/lib/subscriptions/trials";
import {
  upcomingCharges,
  type UpcomingCharge,
} from "@/lib/subscriptions/upcoming";
import { OwedCard } from "./shared/owed-card";
import { TrialActions } from "./trial-actions";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function trialStatusText({ daysLeft, ended, sub }: TrialStatus, year: number) {
  if (ended)
    return `Ended ${formatShortDate(sub.trial_end_date, year)}. Did you keep it?`;
  if (daysLeft === 0) return "Ends today";
  if (daysLeft === 1) return "Ends tomorrow";
  return `${daysLeft} days left`;
}

/**
 * Free trials still waiting on a decision, soonest end first. Trials ending
 * in under 3 days are highlighted; ended ones ask whether it was kept.
 */
function TrialsCard({ trials, year }: { trials: TrialStatus[]; year: number }) {
  return (
    <section
      aria-labelledby="trials-heading"
      className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 id="trials-heading" className="px-4 pt-4 font-semibold">
        Free trials{" "}
        <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
          ({trials.length})
        </span>
      </h2>
      <ul className="mt-1 divide-y divide-zinc-200 dark:divide-zinc-800">
        {trials.map((t) => {
          const { sub } = t;
          const highlight = t.endingSoon || t.ended;
          return (
            <li
              key={sub.id}
              className={`flex flex-col gap-3 px-4 py-3 ${
                highlight ? "bg-amber-50 dark:bg-amber-950/30" : ""
              }`}
            >
              <Link
                href={`/subs/${sub.id}`}
                className="-mx-1 flex items-center gap-3 rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {sub.name}
                    {sub.label && (
                      <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">
                        {sub.label}
                      </span>
                    )}
                  </p>
                  <p
                    className={`text-sm ${
                      highlight
                        ? "font-medium text-amber-800 dark:text-amber-300"
                        : "text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {highlight && (
                      <span aria-hidden="true" className="mr-1">
                        ⚠︎
                      </span>
                    )}
                    {trialStatusText(t, year)}
                  </p>
                </div>
                <p className="shrink-0 text-right text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                  then{" "}
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatMoney(sub.price, sub.currency)}
                  </span>
                  {cycleSuffix(sub.billing_cycle)}
                </p>
              </Link>
              <TrialActions
                id={sub.id}
                name={sub.label ? `${sub.name} (${sub.label})` : sub.name}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** What's charged from today through a week out; each row opens the subscription. */
function UpcomingCard({ charges }: { charges: UpcomingCharge[] }) {
  return (
    <section
      aria-labelledby="upcoming-heading"
      className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 id="upcoming-heading" className="px-4 pt-4 font-semibold">
        Coming up{" "}
        <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
          next 7 days
        </span>
      </h2>
      {charges.length === 0 ? (
        <p className="px-4 pt-1 pb-4 text-sm text-zinc-500 dark:text-zinc-400">
          Nothing renews in the next 7 days.
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-zinc-200 pb-1 dark:divide-zinc-800">
          {charges.map(({ sub, date, daysAway, trialEnds }) => {
            const when = formatWhen(date, daysAway);
            return (
              <li key={`${sub.id}-${date}`}>
                <Link
                  href={`/subs/${sub.id}`}
                  className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 active:bg-zinc-100 dark:hover:bg-zinc-800/50 dark:active:bg-zinc-800"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {sub.name}
                      {sub.label && (
                        <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">
                          {sub.label}
                        </span>
                      )}
                    </p>
                    <p
                      className={`text-sm ${
                        trialEnds
                          ? "font-medium text-amber-700 dark:text-amber-300"
                          : "text-zinc-500 dark:text-zinc-400"
                      }`}
                    >
                      {trialEnds
                        ? `Free trial ends ${daysAway <= 1 ? when.toLowerCase() : when}`
                        : when}
                    </p>
                  </div>
                  <p className="shrink-0 text-right font-semibold tabular-nums">
                    {formatMoney(sub.price, sub.currency)}
                    <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                      {cycleSuffix(sub.billing_cycle)}
                    </span>
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/**
 * Ranked horizontal bars, one per category, largest first, in one hue
 * (category is nominal, so color doesn't re-encode it). Each row prints its
 * amount and share, so the list doubles as the table view and nothing needs
 * a hover to read. Bars are scaled to the largest category.
 */
function CategoryChart({ rows }: { rows: CategorySpending[] }) {
  const max = rows[0].monthly;
  return (
    <section
      aria-labelledby="by-category-heading"
      className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 id="by-category-heading" className="font-semibold">
        By category{" "}
        <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
          this month
        </span>
      </h2>
      <ul className="mt-3 flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.category}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium">
                <span aria-hidden="true">{row.icon}</span>
                {row.label}
              </span>
              <span className="tabular-nums">
                <span className="font-semibold">
                  {formatMoney(row.monthly)}
                </span>{" "}
                <span className="text-zinc-500 dark:text-zinc-400">
                  {Math.round(row.share * 100)}%
                </span>
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-1.5 h-2 rounded-r bg-zinc-100 dark:bg-zinc-800"
            >
              <div
                className="h-2 rounded-r bg-indigo-600 dark:bg-indigo-400"
                style={{ width: `${Math.max((row.monthly / max) * 100, 2)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Switches the totals between your share of shared plans (the default) and
 * their full price. Links, so the choice lives in the URL (?price=full).
 */
function PriceToggle({ full }: { full: boolean }) {
  const option = (href: string, label: string, selected: boolean) => (
    <Link
      href={href}
      scroll={false}
      replace
      aria-current={selected ? "true" : undefined}
      className={`flex h-11 flex-1 items-center justify-center rounded-lg text-sm font-medium focus-visible:outline-2 focus-visible:outline-white ${
        selected
          ? "bg-white text-indigo-700"
          : "text-indigo-50 hover:bg-white/10"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <nav
      aria-label="Count shared plans as"
      className="mt-4 flex gap-1 rounded-xl bg-white/15 p-1"
    >
      {option("/", "Your share", !full)}
      {option("/?price=full", "Full price", full)}
    </nav>
  );
}

/** The Home tab's spending overview. Reads the session and database: render inside <Suspense>. */
export async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [subs, plans, params] = await Promise.all([
    listSubscriptions(),
    listSharedPlans(),
    searchParams,
  ]);
  if (subs === "error" || plans === "error") {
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
  // Shared plans count as just your part, unless the full price is asked for.
  const full = params.price === "full";
  const counted = full ? subs : withYourShare(subs, plans);
  const { paying, trials } = summarizeSpending(counted, today);
  const byCategory = spendingByCategory(counted, today);
  const owed = whoOwesYou(subs, plans, today);
  const sharedIds = new Set(plans.map((p) => p.subscription_id));
  const sharing = subs.some((s) => sharedIds.has(s.id) && s.status === "active");
  const upcoming = upcomingCharges(subs, today);
  const trialList = trialsNeedingAttention(subs, today);

  return (
    <>
      <section
        aria-labelledby="spending-heading"
        className="rounded-2xl bg-indigo-600 p-5 text-white shadow-sm dark:bg-indigo-700"
      >
        <h2
          id="spending-heading"
          className="text-sm font-medium text-indigo-100"
        >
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
        {sharing && <PriceToggle full={full} />}
        {trials.count > 0 && (
          <p className="mt-4 rounded-xl bg-white/15 px-3 py-2 text-sm">
            +{formatMoney(trials.monthly)}/mo once your{" "}
            {trials.count === 1
              ? "free trial ends"
              : `${trials.count} free trials end`}
          </p>
        )}
      </section>
      {trialList.length > 0 && (
        <TrialsCard trials={trialList} year={Number(today.slice(0, 4))} />
      )}
      {plans.length > 0 && <OwedCard {...owed} link />}
      <UpcomingCard charges={upcoming} />
      {byCategory.length > 0 && <CategoryChart rows={byCategory} />}
    </>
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
