import type { Metadata } from "next";
import { StatusPage, PRIMARY_BUTTON } from "@/components/status-page";
import { ReloadButton } from "./reload-button";

export const metadata: Metadata = { title: "Offline · Sorz" };

/**
 * Shown by the service worker (public/sw.js) when there's no connection and
 * the page you opened isn't saved on this device yet. It has no user data,
 * so it can be saved ahead of time.
 */
export default function OfflinePage() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-100 dark:bg-zinc-950">
      <StatusPage
        icon={CloudOffIcon}
        title="You're offline"
        actions={<ReloadButton className={PRIMARY_BUTTON} />}
      >
        This page isn&apos;t saved on your phone yet. Pages you&apos;ve opened
        before still work offline. Check your connection and try again.
      </StatusPage>
    </div>
  );
}

const CloudOffIcon = (
  <svg
    viewBox="0 0 24 24"
    className="size-7"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 3l18 18" />
    <path d="M8.5 8.6A5 5 0 0 0 7 18h10" />
    <path d="M11 6.1A5.5 5.5 0 0 1 17.5 10a4 4 0 0 1 2.8 6.6" />
  </svg>
);
