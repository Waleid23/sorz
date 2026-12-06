"use client";

import { useActionState } from "react";
import {
  resolveTrial,
  type ResolveTrialState,
  type TrialOutcome,
} from "@/lib/subscriptions/actions";

function OutcomeButton({
  id,
  outcome,
  label,
  description,
  primary,
}: {
  id: string;
  outcome: TrialOutcome;
  label: string;
  description: string;
  primary?: boolean;
}) {
  const [state, formAction, pending] = useActionState<ResolveTrialState>(
    resolveTrial.bind(null, id, outcome),
    {},
  );
  return (
    <form action={formAction} className="flex flex-1 flex-col gap-1">
      <button
        type="submit"
        disabled={pending}
        aria-describedby={`${id}-${outcome}-desc`}
        className={`h-11 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-60 ${
          primary
            ? "bg-indigo-600 text-white hover:bg-indigo-500"
            : "border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        }`}
      >
        {pending ? "Saving…" : label}
      </button>
      <span id={`${id}-${outcome}-desc`} className="sr-only">
        {description}
      </span>
      {state.error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
    </form>
  );
}

/** "Keep it" (convert to paid) and "I cancelled it" (cancelled before the charge). */
export function TrialActions({ id, name }: { id: string; name: string }) {
  return (
    <div className="flex gap-2">
      <OutcomeButton
        id={id}
        outcome="kept"
        label="Keep it"
        description={`Convert ${name} to paid. It will count toward your spending.`}
        primary
      />
      <OutcomeButton
        id={id}
        outcome="cancelled"
        label="I cancelled it"
        description={`Mark ${name} as cancelled before the charge. It won't count toward your spending.`}
      />
    </div>
  );
}
