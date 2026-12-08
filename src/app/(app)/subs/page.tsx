import type { Metadata } from "next";
import { Suspense } from "react";
import { SavedNotice } from "@/components/saved-notice";
import { TAB_MAIN, TabHeading } from "@/components/tab-heading";
import {
  SubscriptionList,
  SubscriptionListSkeleton,
} from "./subscription-list";

export const metadata: Metadata = { title: "Subscriptions · Sorz" };

export default function SubsPage() {
  return (
    <main className={TAB_MAIN}>
      <TabHeading
        title="Subscriptions"
        add={{ href: "/subs/new", label: "Add subscription" }}
      />
      {/* Reads the URL, so it sits behind Suspense (cacheComponents). */}
      <Suspense fallback={null}>
        <SavedNotice
          messages={{
            added: "Subscription saved.",
            updated: "Changes saved.",
            deleted: "Subscription deleted.",
          }}
        />
      </Suspense>
      {/* Reads the session and database, so it streams in behind Suspense. */}
      <Suspense fallback={<SubscriptionListSkeleton />}>
        <SubscriptionList />
      </Suspense>
    </main>
  );
}
