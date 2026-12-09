"use client";

import { useSyncExternalStore } from "react";
import {
  getInstallPrompt,
  promptInstall,
  subscribeToInstallPrompt,
} from "@/lib/pwa/install-prompt";

type Mode = "unknown" | "installed" | "prompt" | "ios" | "other";

const noop = () => () => {};

function useMode(): Mode {
  const prompt = useSyncExternalStore(
    subscribeToInstallPrompt,
    getInstallPrompt,
    () => null,
  );
  // Reading the browser only after hydration; the server renders "unknown".
  const env = useSyncExternalStore(noop, readEnv, () => "unknown" as const);
  if (env === "unknown" || env === "installed") return env;
  if (prompt) return "prompt";
  return env;
}

function readEnv(): "installed" | "ios" | "other" {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  // iPadOS reports itself as a Mac, so also check for touch.
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "other";
}

/**
 * "Install Sorz" tile in Settings. Shows the browser's Install button where
 * there is one (Chrome, Edge, Android), steps for iPhone and iPad, where
 * Safari has no button, and a short note once the app is installed.
 */
export function InstallApp() {
  const mode = useMode();
  if (mode === "unknown") return <div className="h-12" />;

  if (mode === "installed")
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Sorz is installed on this device. You&apos;re using it now.
      </p>
    );

  if (mode === "prompt")
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Add Sorz to your home screen. It opens full screen and works offline.
        </p>
        <button
          type="button"
          onClick={() => void promptInstall()}
          className="flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          Install Sorz
        </button>
      </div>
    );

  if (mode === "ios")
    return (
      <div className="flex flex-col gap-2 text-sm text-zinc-600 dark:text-zinc-400">
        <p>
          Add Sorz to your home screen. It opens full screen and works offline.
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Tap the{" "}
            <strong className="text-zinc-900 dark:text-zinc-100">Share</strong>{" "}
            button
            <ShareIcon /> in Safari.
          </li>
          <li>
            Choose{" "}
            <strong className="text-zinc-900 dark:text-zinc-100">
              Add to Home Screen
            </strong>
            .
          </li>
        </ol>
      </div>
    );

  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-400">
      Open your browser&apos;s menu and choose{" "}
      <strong className="text-zinc-900 dark:text-zinc-100">Install app</strong>{" "}
      or{" "}
      <strong className="text-zinc-900 dark:text-zinc-100">
        Add to Home screen
      </strong>
      . Sorz then opens full screen and works offline.
    </p>
  );
}

function ShareIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="mx-1 inline size-4 -translate-y-0.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5v10h14V11h-1" />
    </svg>
  );
}
