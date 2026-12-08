import Link from "next/link";
import { formatMoney } from "@/lib/format";
import type { Debt } from "@/lib/shared/split";

const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);

/**
 * "Who owes me": the total friends owe you right now and who owes what.
 * With `link`, adds a way to the Shared tab (for the dashboard).
 */
export function OwedCard({
  debts,
  total,
  link = false,
}: {
  debts: Debt[];
  total: number;
  link?: boolean;
}) {
  // Someone on two plans is one person.
  const count = new Set(debts.map((d) => d.member.name.trim().toLowerCase()))
    .size;
  return (
    <section
      aria-labelledby="owed-heading"
      className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="px-4 pt-4">
        <h2 id="owed-heading" className="font-semibold">
          Owed to you
        </h2>
        {debts.length === 0 ? (
          <p className="mt-1 pb-4 text-sm text-zinc-500 dark:text-zinc-400">
            Everyone&apos;s paid up.
          </p>
        ) : (
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            <span className="text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
              {formatMoney(total)}
            </span>{" "}
            from {people(count)}
          </p>
        )}
      </div>
      {debts.length > 0 && (
        <ul className="mt-2 divide-y divide-zinc-200 border-t border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {debts.map(({ sub, member, amount }) => (
            <li
              key={member.id}
              className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm"
            >
              <p className="min-w-0 flex-1 truncate">
                <span className="font-medium">{member.name}</span>{" "}
                <span className="text-zinc-500 dark:text-zinc-400">
                  for {sub.name}
                  {sub.label && ` (${sub.label})`}
                </span>
              </p>
              <p className="shrink-0 font-semibold tabular-nums">
                {formatMoney(amount, sub.currency)}
              </p>
            </li>
          ))}
        </ul>
      )}
      {link && (
        <Link
          href="/shared"
          className="flex h-12 items-center justify-center border-t border-zinc-200 text-sm font-medium text-indigo-700 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:border-zinc-800 dark:text-indigo-300 dark:hover:bg-zinc-800/50"
        >
          {debts.length > 0 ? "Mark payments" : "See shared plans"}
        </Link>
      )}
    </section>
  );
}
