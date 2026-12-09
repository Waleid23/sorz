"use client";

import { useOffline } from "next/offline";

/**
 * A strip above the bottom nav while there's no connection. Pages and taps
 * you make meanwhile wait and finish on their own when you're back online
 * (next.config.ts turns on experimental.useOffline).
 */
export function OfflineBanner() {
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 pb-2"
    >
      <p className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
        You&apos;re offline. Changes will save when you&apos;re back.
      </p>
    </div>
  );
}
