import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { AccountSection } from "./account-section";

export const metadata: Metadata = { title: "Settings · Sorz" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <section aria-labelledby="account-heading">
          <h2
            id="account-heading"
            className="mb-3 text-sm font-semibold text-zinc-500 uppercase"
          >
            Account
          </h2>
          <Suspense
            fallback={
              <div className="h-28 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
            }
          >
            <AccountSection />
          </Suspense>
        </section>
      </main>
    </>
  );
}
