import type { Metadata } from "next";
import { Suspense } from "react";
import { TAB_MAIN, TabHeading } from "@/components/tab-heading";
import { AccountSection } from "./account-section";
import { InstallApp } from "./install-app";

export const metadata: Metadata = { title: "Settings · Sorz" };

export default function SettingsPage() {
  return (
    <main className={TAB_MAIN}>
      <TabHeading title="Settings" />
      <section
        aria-labelledby="account-heading"
        className="rounded-[20px] bg-white p-4 dark:bg-zinc-900"
      >
        <h2
          id="account-heading"
          className="mb-3 text-sm font-semibold text-zinc-600 uppercase dark:text-zinc-400"
        >
          Account
        </h2>
        <Suspense
          fallback={
            <div className="h-28 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-900" />
          }
        >
          <AccountSection />
        </Suspense>
      </section>
      <section
        aria-labelledby="install-heading"
        className="rounded-[20px] bg-white p-4 dark:bg-zinc-900"
      >
        <h2
          id="install-heading"
          className="mb-3 text-sm font-semibold text-zinc-600 uppercase dark:text-zinc-400"
        >
          Install Sorz
        </h2>
        <InstallApp />
      </section>
    </main>
  );
}
