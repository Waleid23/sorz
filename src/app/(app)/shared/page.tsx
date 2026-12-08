import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { SavedNotice } from "@/components/saved-notice";
import { SharedPlans, SharedPlansSkeleton } from "./shared-plans";

export const metadata: Metadata = { title: "Shared plans · Sorz" };

export default function SharedPage() {
  return (
    <>
      <PageHeader title="Shared plans" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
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
    </>
  );
}
