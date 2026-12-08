"use client";

import { useSearchParams } from "next/navigation";

/**
 * After the confirmation email link (see /auth/confirm): "done" when the
 * email is confirmed but the link was opened in a different browser, so
 * there's no automatic login; "failed" when the link didn't confirm it.
 */
export function ConfirmNotice() {
  const status = useSearchParams().get("confirm");
  if (status === "done") {
    return (
      <p
        role="status"
        className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
      >
        Your email is confirmed. Log in to get started.
      </p>
    );
  }
  if (status === "failed") {
    return (
      <p
        role="status"
        className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
      >
        That confirmation link didn&apos;t work. It may have expired or already
        been used. Try logging in; if your email isn&apos;t confirmed yet, sign
        up again for a new link.
      </p>
    );
  }
  return null;
}
