import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { initial, ServiceBadge } from "@/components/service-badge";
import { cycleSuffix, formatMoney, formatShortDate } from "@/lib/format";
import { todayISO } from "@/lib/renewals";
import { listSharedPlans } from "@/lib/shared/queries";
import { splitPlan, whoOwesYou, withYourShare } from "@/lib/shared/split";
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
  nextCharges,
  upcomingCharges,
  type UpcomingCharge,
} from "@/lib/subscriptions/upcoming";
import { PaidButton } from "./shared/paid-button";
import { TrialActions } from "./trial-actions";

/** White tile on the grey Home background. */
const TILE = "rounded-[20px] bg-white dark:bg-zinc-900";
const MUTED = "text-zinc-600 dark:text-zinc-400";
const SECTION_LINK =
  "flex min-h-11 items-center rounded-lg px-1 text-sm font-medium text-indigo-700 hover:text-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-indigo-300";

/** How many charges come up within this many days get the highlight. */
const SOON_DAYS = 7;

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
      className={`overflow-hidden ${TILE}`}
    >
      <h2 id="trials-heading" className="px-4 pt-4 text-[17px] font-bold">
        Free trials{" "}
        <span className={`text-sm font-normal ${MUTED}`}>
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
                <ServiceBadge
                  name={sub.name}
                  category={sub.category}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {sub.name}
                    {sub.label && (
                      <span className={`ml-2 text-sm font-normal ${MUTED}`}>
                        {sub.label}
                      </span>
                    )}
                  </p>
                  <p
                    className={`text-sm ${
                      highlight
                        ? "font-medium text-amber-800 dark:text-amber-300"
                        : MUTED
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
                <p
                  className={`shrink-0 text-right text-sm tabular-nums ${MUTED}`}
                >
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

/** "Renews today", "In 3 days", "Trial ends tomorrow", or a date further out. */
function whenText({ date, daysAway, trialEnds }: UpcomingCharge, year: number) {
  const day =
    daysAway === 0
      ? "today"
      : daysAway === 1
        ? "tomorrow"
        : daysAway <= SOON_DAYS
          ? `in ${daysAway} days`
          : formatShortDate(date, year);
  if (trialEnds) return `Trial ends ${day}`;
  if (daysAway <= 1) return `Renews ${day}`;
  return daysAway <= SOON_DAYS ? `In ${daysAway} days` : day;
}

/**
 * The next charge of each subscription as a grid of tiles, soonest first.
 * Charges in the next 7 days are outlined.
 */
function RenewingSoon({
  charges,
  yourShare,
  year,
}: {
  charges: UpcomingCharge[];
  /** Your part of each shared subscription, by id. */
  yourShare: Map<string, number>;
  year: number;
}) {
  return (
    <section aria-labelledby="renewing-heading">
      <div className="mb-1.5 flex items-center justify-between">
        <h2 id="renewing-heading" className="text-[17px] font-bold">
          Renewing soon
        </h2>
        <Link href="/calendar" className={SECTION_LINK}>
          Calendar
        </Link>
      </div>
      {charges.length === 0 ? (
        <p className={`${TILE} p-4 text-sm ${MUTED}`}>
          Nothing active to renew. Paused and cancelled subscriptions don&apos;t
          show here.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2.5">
          {charges.map((charge) => {
            const { sub } = charge;
            const soon = charge.daysAway <= SOON_DAYS;
            const share = yourShare.get(sub.id);
            return (
              <li key={sub.id}>
                <Link
                  href={`/subs/${sub.id}`}
                  className={`flex h-full flex-col gap-3.5 p-3.5 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 active:bg-zinc-100 dark:hover:bg-zinc-800/60 ${TILE} ${
                    soon ? "ring-2 ring-indigo-600 dark:ring-indigo-400" : ""
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <ServiceBadge name={sub.name} category={sub.category} />
                    {share !== undefined && (
                      <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        Shared
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {sub.name}
                    </span>
                    {sub.label && (
                      <span className={`block truncate text-xs ${MUTED}`}>
                        {sub.label}
                      </span>
                    )}
                    <span
                      className={`mt-0.5 block text-[13px] ${
                        charge.trialEnds
                          ? "font-semibold text-amber-700 dark:text-amber-300"
                          : soon
                            ? "font-semibold text-indigo-700 dark:text-indigo-300"
                            : MUTED
                      }`}
                    >
                      {whenText(charge, year)}
                    </span>
                  </span>
                  <span className="mt-auto">
                    <span className="block text-lg font-bold tabular-nums">
                      {formatMoney(sub.price, sub.currency)}
                      <span className={`text-[13px] font-normal ${MUTED}`}>
                        {cycleSuffix(sub.billing_cycle)}
                      </span>
                    </span>
                    {share !== undefined && (
                      <span className={`block text-xs ${MUTED}`}>
                        you pay {formatMoney(share, sub.currency)}
                      </span>
                    )}
                  </span>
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
    <section aria-labelledby="by-category-heading" className={`${TILE} p-4`}>
      <h2 id="by-category-heading" className="text-[17px] font-bold">
        By category{" "}
        <span className={`text-sm font-normal ${MUTED}`}>this month</span>
      </h2>
      <ul className="mt-3 flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.category}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium">
                <CategoryIcon
                  category={row.category}
                  className={`size-4 self-center ${MUTED}`}
                />
                {row.label}
              </span>
              <span className="tabular-nums">
                <span className="font-semibold">
                  {formatMoney(row.monthly)}
                </span>{" "}
                <span className={MUTED}>{Math.round(row.share * 100)}%</span>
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

function Stat({
  label,
  value,
  href,
  tone,
}: {
  label: string;
  value: string;
  href?: string;
  tone?: "amber";
}) {
  const body = (
    <>
      <span className={`block text-[13px] ${MUTED}`}>{label}</span>
      <span
        className={`mt-1 block text-[22px] font-bold tabular-nums ${
          tone === "amber" ? "text-amber-700 dark:text-amber-400" : ""
        }`}
      >
        {value}
      </span>
    </>
  );
  const className = `${TILE} block p-4`;
  return href ? (
    <Link
      href={href}
      className={`${className} hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-zinc-800/60`}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** The Home tab's overview. Reads the session and database: render inside <Suspense>. */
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
      <div
        className={`flex flex-col items-center gap-4 p-8 text-center ${TILE}`}
      >
        <div>
          <p className="font-medium">Nothing to total yet</p>
          <p className={`mt-1 text-sm ${MUTED}`}>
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
  const year = Number(today.slice(0, 4));
  // Shared plans count as just your part, unless the full price is asked for.
  const full = params.price === "full";
  const counted = full ? subs : withYourShare(subs, plans);
  const { paying, trials } = summarizeSpending(counted, today);
  const byCategory = spendingByCategory(counted, today);
  const trialList = trialsNeedingAttention(subs, today);
  const { debts, total: owed } = whoOwesYou(subs, plans, today);

  const subsById = new Map(subs.map((s) => [s.id, s]));
  const yourShare = new Map(
    plans
      .filter((p) => subsById.has(p.subscription_id))
      .map((p) => [
        p.subscription_id,
        splitPlan(subsById.get(p.subscription_id)!.price, p).yours,
      ]),
  );
  const sharing = subs.some(
    (s) => yourShare.has(s.id) && s.status === "active",
  );
  // At least 4 tiles, and every subscription charged in the next week.
  const dueThisWeek = new Set(
    upcomingCharges(subs, today, SOON_DAYS).map((c) => c.sub.id),
  ).size;
  const tiles = nextCharges(
    subs,
    today,
    Math.max(4, dueThisWeek + (dueThisWeek % 2)),
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <section
          aria-labelledby="spending-heading"
          className="col-span-2 rounded-[20px] bg-indigo-600 p-[18px] text-white dark:bg-indigo-700"
        >
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 id="spending-heading" className="text-[13px] text-indigo-100">
                {MONTHS[Number(today.slice(5, 7)) - 1].label}
                {sharing && (full ? " · full price" : " · your share")}
              </h2>
              <p className="mt-0.5 text-4xl font-extrabold tracking-tight tabular-nums">
                {formatMoney(paying.monthly)}
              </p>
            </div>
            {sharing && (
              <Link
                href={full ? "/" : "/?price=full"}
                replace
                scroll={false}
                className="flex h-11 shrink-0 items-center rounded-xl bg-indigo-800 px-3.5 text-[13px] font-medium hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-white dark:bg-indigo-900 dark:hover:bg-indigo-950"
              >
                {full ? "Your share" : "Full price"}
              </Link>
            )}
          </div>
          {trials.count > 0 && (
            <p className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-sm">
              +{formatMoney(trials.monthly)}/mo once your{" "}
              {trials.count === 1
                ? "free trial ends"
                : `${trials.count} free trials end`}
            </p>
          )}
        </section>
        <Stat label="Per year" value={formatMoney(paying.yearly)} />
        {plans.length > 0 ? (
          <Stat
            label="Owed to you"
            value={formatMoney(owed)}
            href="/shared"
            tone={owed > 0 ? "amber" : undefined}
          />
        ) : (
          <Stat label="Subscriptions" value={String(paying.count)} />
        )}
      </div>

      {trialList.length > 0 && <TrialsCard trials={trialList} year={year} />}

      <RenewingSoon charges={tiles} yourShare={yourShare} year={year} />

      {plans.length > 0 && (
        <section aria-labelledby="owes-heading" className={`${TILE} p-4`}>
          <div className="flex items-center justify-between">
            <h2 id="owes-heading" className="text-[17px] font-bold">
              Who owes you
            </h2>
            <Link href="/shared" className={SECTION_LINK}>
              Shared plans
            </Link>
          </div>
          {debts.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>Everyone&apos;s paid up.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2.5">
              {debts.map(({ sub, member, amount }) => (
                <li key={member.id} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                  >
                    {initial(member.name)}
                  </span>
                  <p className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-semibold">
                      {member.name}
                    </span>
                    <span className={`block truncate ${MUTED}`}>
                      {formatMoney(amount, sub.currency)} for {sub.name}
                    </span>
                  </p>
                  <PaidButton
                    memberId={member.id}
                    paid={false}
                    label={`${member.name} for ${sub.name}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {byCategory.length > 0 && <CategoryChart rows={byCategory} />}
    </>
  );
}

/** Placeholder shown while the dashboard loads. */
export function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-2.5">
      <div className="col-span-2 h-28 animate-pulse rounded-[20px] bg-zinc-200 dark:bg-zinc-900" />
      <div className="h-20 animate-pulse rounded-[20px] bg-zinc-200 dark:bg-zinc-900" />
      <div className="h-20 animate-pulse rounded-[20px] bg-zinc-200 dark:bg-zinc-900" />
    </div>
  );
}
