"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  AlertIcon,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  StatusPage,
} from "./status-page";

/**
 * The body of the error.tsx pages: a plain-language message, Try again
 * (re-fetches and re-renders the page), and a way Home. The real error is
 * logged to the console only; server errors arrive as a generic message
 * with an id (`digest`) that matches the server logs.
 */
export function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  return (
    <StatusPage
      icon={AlertIcon}
      title="Something went wrong"
      actions={
        <>
          <button
            type="button"
            onClick={() => retry()}
            className={PRIMARY_BUTTON}
          >
            Try again
          </button>
          <Link href="/" className={SECONDARY_BUTTON}>
            Go to Home
          </Link>
        </>
      }
    >
      <p>
        {offline
          ? "You look offline. Check your connection, then try again."
          : "Sorz couldn't load this page. Your data is safe. Try again in a moment."}
      </p>
    </StatusPage>
  );
}
