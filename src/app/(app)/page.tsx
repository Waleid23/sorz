import type { Metadata } from "next";
import { TAB_MAIN, TabHeading } from "@/components/tab-heading";
import { Suspense } from "react";
import { Dashboard, DashboardSkeleton } from "./dashboard";

export const metadata: Metadata = { title: "Home · Sorz" };

/**
 * The Home tab: a heading with a quick Add button, then the dashboard's
 * tiles.
 */
export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <main className={TAB_MAIN}>
      <TabHeading
        title="Your subscriptions"
        add={{ href: "/subs/new", label: "Add subscription" }}
      />
      {/* Reads the session and database, so it streams in behind Suspense. */}
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
