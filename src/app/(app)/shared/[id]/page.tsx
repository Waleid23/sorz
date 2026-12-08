import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { cycleSuffix, formatMoney } from "@/lib/format";
import { saveSharedPlan } from "@/lib/shared/actions";
import { getSharedPlan } from "@/lib/shared/queries";
import { getSubscription } from "@/lib/subscriptions/queries";
import { LoadError, SubscriptionFormSkeleton } from "../../subs/form-skeleton";
import { ShareForm } from "../share-form";
import { StopSharing } from "../stop-sharing";

export const metadata: Metadata = { title: "Split a plan · Sorz" };

/** Loads the subscription and its plan (if shared yet). Reads params and the session, so it sits behind Suspense. */
async function EditSharedPlan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [sub, plan] = await Promise.all([
    getSubscription(id),
    getSharedPlan(id),
  ]);
  if (sub === "error" || plan === "error") return <LoadError />;
  if (!sub) notFound();
  const name = sub.label ? `${sub.name} (${sub.label})` : sub.name;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold">
          {sub.name}
          {sub.label && (
            <span className="ml-2 text-base font-normal text-zinc-600 dark:text-zinc-400">
              {sub.label}
            </span>
          )}
        </h2>
        <p className="text-sm text-zinc-600 tabular-nums dark:text-zinc-400">
          {formatMoney(sub.price, sub.currency)}
          {cycleSuffix(sub.billing_cycle)}
        </p>
      </div>
      <ShareForm
        action={saveSharedPlan.bind(null, sub.id)}
        price={sub.price}
        currency={sub.currency}
        initialSplit={plan?.split_type ?? "equal"}
        initialMembers={(plan?.members ?? []).map((m) => ({
          id: m.id,
          name: m.name,
          share: m.share_amount === null ? "" : m.share_amount.toFixed(2),
        }))}
        submitLabel={plan ? "Save changes" : "Start splitting"}
      />
      {plan && <StopSharing id={sub.id} name={name} />}
    </div>
  );
}

export default function SharedPlanPage({ params }: PageProps<"/shared/[id]">) {
  return (
    <>
      <PageHeader title="Split with friends" backHref="/shared" />
      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <Suspense fallback={<SubscriptionFormSkeleton />}>
          <EditSharedPlan params={params} />
        </Suspense>
      </main>
    </>
  );
}
