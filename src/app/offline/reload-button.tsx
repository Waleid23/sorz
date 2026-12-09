"use client";

/** Reloads the page; the service worker serves it if the network is back. */
export function ReloadButton({ className }: { className: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.location.reload()}
    >
      Try again
    </button>
  );
}
