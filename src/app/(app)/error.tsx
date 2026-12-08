"use client";

import { ErrorPage } from "@/components/error-page";

/** Errors inside the tabs; the bottom bar stays so you can move on. */
export default function AppError(props: { error: unknown; retry: () => void }) {
  return <ErrorPage {...props} />;
}
