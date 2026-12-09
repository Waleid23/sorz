"use client";

import { useEffect } from "react";

/**
 * Deletes the pages the service worker saved for offline use. Rendered on
 * the login and signup pages, so after logging out nobody else using this
 * phone can open your saved subscriptions. Logging out is a client-side
 * navigation, which the service worker doesn't see, so this does it here.
 */
export function ClearSavedPages() {
  useEffect(() => {
    if (!("caches" in window)) return;
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("sorz-pages-"))
            .map((key) => caches.delete(key)),
        ),
      )
      .catch(() => {});
  }, []);
  return null;
}
