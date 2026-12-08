import Link from "next/link";
import { cycleSuffix, formatMoney, formatShortDate } from "@/lib/format";
import { todayISO, type ISODate } from "@/lib/renewals";
import { listSharedPlans } from "@/lib/shared/queries";
import {
  isPaid,
  splitPlan,
  whoOwesYou,
  type SharedPlan,
} from "@/lib/shared/split";
import { listSubscriptions } from "@/lib/subscriptions/queries";
import { countsTowardTotals, inTrial } from "@/lib/subscriptions/spending";
import type { Subscription } from "@/lib/subscriptions/types";
import { OwedCard } from "./owed-card";
import { PaidButton } from "./paid-button";

/** Why nobody owes anything on a plan that isn't being charged, or null if it is. */
function notChargedReason(sub: Subscription, today: ISODate): string | null {
  if (sub.status === "paused") return "Paused, so nothing is due.";
  if (sub.status === "cancelled") return "Cancelled, so nothing is due.";
  if (inTrial(sub, today)) return "Free trial, so nothing is due yet.";
  return null;
}

function PlanCard({
  sub,
  plan,
  today,
}: {
  sub: Subscription;
  plan: SharedPlan;
  today: ISODate;
}) {
  const split = splitPlan(sub.price, plan);
  const charged = countsTowardTotals(sub, today);
  const reason = notChargedReason(sub, today);
  const year = Number(today.slice(0, 4));
  const headingId = `plan-${plan.id}`;

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <Link
        href={`/shared/${sub.id}`}
        className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 active:bg-zinc-100 dark:hover:bg-zinc-800/50 dark:active:bg-zinc-800"
      >
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="truncate font-semibold">
            {sub.name}
            {sub.label && (
              <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">
                {sub.label}
              </span>
            )}
          </h2>
          <p className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
            {formatMoney(sub.price, sub.currency)}
            {cycleSuffix(sub.billing_cycle)} ·{" "}
            {plan.split_type === "equal" ? "split evenly" : "custom split"} · you
            pay{" "}
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {formatMoney(split.yours, sub.currency)}
            </span>
          </p>
        </div>
        <span className="shrink-0 text-sm font-medium text-indigo-700 dark:text-indigo-300">
          Edit
        </span>
      </Link>
      {reason && (
        <p className="border-t border-zinc-200 px-4 py-2 text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          {reason}
        </p>
      )}
      <ul className="divide-y divide-zinc-200 border-t border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {split.members.map(({ member, share }) => {
          const paid = isPaid(member, today);
          const owes = charged && share > 0 && !paid;
          let status: string;
          if (paid) {
            status = member.paid_through_date
              ? `Paid · next due ${formatShortDate(member.paid_through_date, year)}`
              : "Paid";
          } else if (owes) {
            status = "Owes you";
          } else {
            status = "Nothing due";
          }
          return (
            <li
              key={member.id}
              className="flex min-h-16 items-center gap-3 px-4 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{member.name}</span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatMoney(share, sub.currency)}
                  </span>
                </p>
                <p
                  className={`text-sm ${
                    owes
                      ? "font-medium text-amber-700 dark:text-amber-300"
                      : paid
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {status}
                </p>
              </div>
              {(paid || owes) && (
                <PaidButton
                  memberId={member.id}
                  paid={paid}
                  label={`${member.name} for ${sub.name}`}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The Shared tab: who owes you, then each shared plan. Reads the session and database: render inside <Suspense>. */
export async function SharedPlans() {
  const [subs, plans] = await Promise.all([
    listSubscriptions(),
    listSharedPlans(),
  ]);
  if (subs === "error" || plans === "error") {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
        Couldn&apos;t load your shared plans. Refresh the page to try again.
      </p>
    );
  }

  const shareLink = (
    <Link
      href="/shared/new"
      className="flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
    >
      <span aria-hidden="true" className="text-xl leading-none">
        +
      </span>
      Split a subscription
    </Link>
  );

  if (plans.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
        <div>
          <p className="font-medium">No shared plans yet</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Split a subscription with friends to see what each person pays and
            who still owes you.
          </p>
        </div>
        {shareLink}
      </div>
    );
  }

  const today = todayISO();
  const byId = new Map(subs.map((s) => [s.id, s]));
  const { debts, total } = whoOwesYou(subs, plans, today);
  const sorted = plans
    .filter((p) => byId.has(p.subscription_id))
    .sort((a, b) =>
      byId
        .get(a.subscription_id)!
        .name.localeCompare(byId.get(b.subscription_id)!.name),
    );

  return (
    <>
      <OwedCard debts={debts} total={total} />
      {shareLink}
      {sorted.map((plan) => (
        <PlanCard
          key={plan.id}
          sub={byId.get(plan.subscription_id)!}
          plan={plan}
          today={today}
        />
      ))}
    </>
  );
}

/** Placeholder shown while shared plans load. */
export function SharedPlansSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="h-28 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
      <div className="h-40 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
    </div>
  );
}
