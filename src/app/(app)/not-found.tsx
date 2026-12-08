import Link from "next/link";
import {
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  SearchIcon,
  StatusPage,
} from "@/components/status-page";

/**
 * Shown inside the tabs when a page calls notFound(): a subscription or
 * shared plan that was deleted, or isn't yours.
 */
export default function AppNotFound() {
  return (
    <StatusPage
      icon={SearchIcon}
      title="Couldn't find that"
      actions={
        <>
          <Link href="/subs" className={PRIMARY_BUTTON}>
            See your subscriptions
          </Link>
          <Link href="/" className={SECONDARY_BUTTON}>
            Go to Home
          </Link>
        </>
      }
    >
      <p>It may have been deleted, or the link is wrong.</p>
    </StatusPage>
  );
}
