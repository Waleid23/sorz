import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Dashboard, DashboardSkeleton } from "./dashboard";

export const metadata: Metadata = { title: "Home · Sorz" };

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <PageHeader title="Home" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
        {/* Reads the session and database, so it streams in behind Suspense. */}
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
