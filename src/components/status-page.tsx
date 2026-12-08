import type { ReactNode } from "react";

/** Shared buttons for the 404 and error pages. */
export const PRIMARY_BUTTON =
  "flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
export const SECONDARY_BUTTON =
  "flex h-12 items-center justify-center rounded-xl px-5 text-base font-medium text-zinc-700 hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-zinc-300 dark:hover:bg-zinc-800";

/**
 * A centered message in a white tile, for "not found" and "something went
 * wrong". `actions` are the buttons under it.
 */
export function StatusPage({
  icon,
  title,
  children,
  actions,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-6">
      <div className="flex flex-col items-center gap-5 rounded-[20px] bg-white p-8 text-center dark:bg-zinc-900">
        <span
          aria-hidden="true"
          className="flex size-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
        >
          {icon}
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <div className="mt-2 text-zinc-600 dark:text-zinc-400">
            {children}
          </div>
        </div>
        <div className="flex w-full flex-col gap-2">{actions}</div>
      </div>
    </main>
  );
}

export const SearchIcon = (
  <svg
    viewBox="0 0 24 24"
    className="size-7"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

export const AlertIcon = (
  <svg
    viewBox="0 0 24 24"
    className="size-7"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 3l10 18H2z" />
    <path d="M12 10v4M12 17.5h.01" />
  </svg>
);
