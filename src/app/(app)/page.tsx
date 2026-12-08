import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Dashboard, DashboardSkeleton } from "./dashboard";

export const metadata: Metadata = { title: "Home · Sorz" };

/**
 * The Home tab: no top bar, just a heading with a quick Add button, then the
 * dashboard's tiles on a grey background.
 */
export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-100 pt-[env(safe-area-inset-top)] dark:bg-zinc-950">
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight">
            Your subscriptions
          </h1>
          <Link
            href="/subs/new"
            aria-label="Add subscription"
            className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
        </div>
        {/* Reads the session and database, so it streams in behind Suspense. */}
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
