import type { Metadata } from "next";
import { Suspense } from "react";
import { SavedNotice } from "@/components/saved-notice";
import { TAB_MAIN, TabHeading } from "@/components/tab-heading";
import { SharedPlans, SharedPlansSkeleton } from "./shared-plans";

export const metadata: Metadata = { title: "Shared plans · Sorz" };

export default function SharedPage() {
  return (
    <main className={TAB_MAIN}>
      <TabHeading
        title="Shared plans"
        add={{ href: "/shared/new", label: "Split a subscription" }}
      />
      {/* Reads the URL, so it sits behind Suspense (cacheComponents). */}
      <Suspense fallback={null}>
        <SavedNotice
          messages={{ saved: "Split saved.", stopped: "Stopped sharing." }}
        />
      </Suspense>
      {/* Reads the session and database, so it streams in behind Suspense. */}
      <Suspense fallback={<SharedPlansSkeleton />}>
        <SharedPlans />
      </Suspense>
    </main>
  );
}
