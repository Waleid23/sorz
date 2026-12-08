"use client";

import { useSearchParams } from "next/navigation";

/**
 * Confirms a save or delete after a form redirects with a flag in the URL,
 * e.g. /subs?added=1 shows `messages.added`.
 */
export function SavedNotice({
  messages,
}: {
  messages: Record<string, string>;
}) {
  const params = useSearchParams();
  const key = Object.keys(messages).find((k) => params.get(k) === "1");
  if (!key) return null;
  return (
    <p
      role="status"
      className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
    >
      {messages[key]}
    </p>
  );
}
