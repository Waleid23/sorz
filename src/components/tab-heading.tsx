import Link from "next/link";

/**
 * The big title at the top of each tab (no top bar), with an optional round
 * + button for the tab's main action. Sub-pages use PageHeader instead,
 * which has a back arrow.
 */
export function TabHeading({
  title,
  add,
}: {
  title: string;
  /** Where the + button goes and what it does, for screen readers. */
  add?: { href: string; label: string };
}) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight">
        {title}
      </h1>
      {add && (
        <Link
          href={add.href}
          aria-label={add.label}
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-6"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
      )}
    </div>
  );
}

/** Page body for a tab: grey background, room for the phone's notch. */
export const TAB_MAIN =
  "mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-6";
