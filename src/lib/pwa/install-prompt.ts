"use client";

/**
 * Chrome and Android fire `beforeinstallprompt` once, early, on whatever page
 * is open, often before Settings is visited. listenForInstallPrompt() (called
 * from the root layout) keeps that event here so the Install button in
 * Settings can use it later.
 */

/** Not in the TypeScript DOM types yet. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let saved: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

let listening = false;
export function listenForInstallPrompt() {
  if (listening) return;
  listening = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // We show our own button instead of the mini-bar.
    saved = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    saved = null;
    notify();
  });
}

export const getInstallPrompt = () => saved;

export function subscribeToInstallPrompt(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Shows the browser's install dialog. The event can only be used once. */
export async function promptInstall() {
  const event = saved;
  if (!event) return;
  saved = null;
  notify();
  await event.prompt();
}
