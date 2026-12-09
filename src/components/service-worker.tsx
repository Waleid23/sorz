"use client";

import { useEffect } from "react";
import { listenForInstallPrompt } from "@/lib/pwa/install-prompt";

/**
 * Registers public/sw.js, which lets the installed app open offline, and
 * starts listening for the browser's install prompt (see install-prompt.ts).
 * The worker only runs in production: in `next dev` it would serve stale files.
 */
export function ServiceWorker() {
  useEffect(() => {
    listenForInstallPrompt();
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // No service worker just means no offline support; the app still works.
      });
  }, []);
  return null;
}
