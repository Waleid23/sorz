import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { cycleSuffix, formatMoney } from "@/lib/format";
import { listSharedPlans } from "@/lib/shared/queries";
import { listSubscriptions } from "@/lib/subscriptions/queries";
import { isActive } from "@/lib/subscriptions/spending";

export const metadata: Metadata = { title: "Split a subscription · Sorz" };

/** Active subscriptions that aren't shared yet; each opens the split form. Reads the session: render inside <Suspense>. */
async function SubscriptionPicker() {
  const [subs, plans] = await Promise.all([
    listSubscriptions(),
    listSharedPlans(),
  ]);
  if (subs === "error" || plans === "error") {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
        Couldn&apos;t load your subscriptions. Refresh the page to try again.
      </p>
    );
  }
  const shared = new Set(plans.map((p) => p.subscription_id));
  const choices = subs
    .filter((s) => isActive(s) && !shared.has(s.id))
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        (a.label ?? "").localeCompare(b.label ?? ""),
    );

  if (choices.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {subs.length === 0
            ? "Add a subscription first, then you can split it with friends."
            : "All your active subscriptions are already shared."}
        </p>
        <Link
          href="/subs/new"
          className="flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          Add a subscription
        </Link>
      </div>
    );
  }

  return (
    <section aria-labelledby="pick-heading">
      <h2 id="pick-heading" className="mb-2 text-sm font-medium">
        Which one do you split?
      </h2>
      <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
        {choices.map((sub) => (
          <li key={sub.id}>
            <Link
              href={`/shared/${sub.id}`}
              className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 active:bg-zinc-100 dark:hover:bg-zinc-800/50 dark:active:bg-zinc-800"
            >
              <p className="min-w-0 flex-1 truncate font-medium">
                {sub.name}
                {sub.label && (
                  <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">
                    {sub.label}
                  </span>
                )}
              </p>
              <p className="shrink-0 text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                {formatMoney(sub.price, sub.currency)}
                {cycleSuffix(sub.billing_cycle)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function NewSharedPlanPage() {
  return (
    <>
      <PageHeader title="Split a subscription" backHref="/shared" />
      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-48 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900"
            />
          }
        >
          <SubscriptionPicker />
        </Suspense>
      </main>
    </>
  );
}
