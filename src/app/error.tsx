"use client";

import { ErrorPage } from "@/components/error-page";

/** Errors outside the tabs (login, sign-up). */
export default function RootError(props: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-100 dark:bg-zinc-950">
      <ErrorPage {...props} />
    </div>
  );
}
