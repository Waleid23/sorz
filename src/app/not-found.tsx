import type { Metadata } from "next";
import Link from "next/link";
import {
  PRIMARY_BUTTON,
  SearchIcon,
  StatusPage,
} from "@/components/status-page";

export const metadata: Metadata = { title: "Page not found · Sorz" };

/** Any address that doesn't exist (outside the tabs, so no bottom bar). */
export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-100 dark:bg-zinc-950">
      <StatusPage
        icon={SearchIcon}
        title="Page not found"
        actions={
          <Link href="/" className={PRIMARY_BUTTON}>
            Go to Home
          </Link>
        }
      >
        <p>
          There&apos;s nothing at this address. Check the link, or start from
          Home.
        </p>
      </StatusPage>
    </div>
  );
}
