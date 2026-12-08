"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** How long a toast stays up. */
const SHOW_MS = 4000;

/**
 * A toast confirming a save or delete after a form redirects with a flag in
 * the URL, e.g. /subs?added=1 shows `messages.added`. It sits above the
 * bottom bar, disappears after a few seconds (or on ×), and takes the flag
 * out of the URL so a refresh doesn't show it again.
 */
export function SavedNotice({
  messages,
}: {
  messages: Record<string, string>;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const key = Object.keys(messages).find((k) => params.get(k) === "1");

  // Copy the message into state, since the flag is about to leave the URL.
  const [shown, setShown] = useState<{ key: string; text: string } | null>(
    null,
  );
  const [seenKey, setSeenKey] = useState<string | undefined>();
  if (key !== seenKey) {
    setSeenKey(key);
    if (key) setShown({ key, text: messages[key] });
  }

  useEffect(() => {
    if (!key) return;
    const rest = new URLSearchParams(params);
    rest.delete(key);
    const query = rest.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }, [key, params, pathname, router]);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  // The live region is always there, so screen readers announce what appears in it.
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4"
    >
      {shown && (
        <div className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-zinc-900 py-1.5 pr-1.5 pl-4 text-sm font-medium text-white shadow-lg motion-safe:animate-[toast-in_200ms_ease-out] dark:bg-zinc-100 dark:text-zinc-900">
          <svg
            viewBox="0 0 24 24"
            className="size-5 shrink-0 text-emerald-400 dark:text-emerald-600"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          <p className="flex-1">{shown.text}</p>
          <button
            type="button"
            onClick={() => setShown(null)}
            aria-label="Dismiss"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400 dark:text-zinc-500 dark:hover:bg-black/10 dark:hover:text-zinc-900"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
