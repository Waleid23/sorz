"use client";

import { useActionState } from "react";
import { setMemberPaid, type ActionResult } from "@/lib/shared/actions";

/**
 * "Mark paid" for someone who owes, or "Undo" for someone marked paid.
 * `label` names the person and plan for screen readers.
 */
export function PaidButton({
  memberId,
  paid,
  label,
}: {
  memberId: string;
  paid: boolean;
  label: string;
}) {
  const [state, formAction, pending] = useActionState<ActionResult>(
    setMemberPaid.bind(null, memberId, !paid),
    {},
  );
  return (
    <form
      action={formAction}
      className="flex shrink-0 flex-col items-end gap-1"
    >
      <button
        type="submit"
        disabled={pending}
        aria-label={
          paid ? `Undo: mark ${label} as owing` : `Mark ${label} as paid`
        }
        className={`h-11 min-w-24 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-60 ${
          paid
            ? "text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
            : "bg-indigo-600 text-white hover:bg-indigo-500"
        }`}
      >
        {pending ? "Saving…" : paid ? "Undo" : "Mark paid"}
      </button>
      {state.error && (
        <p
          role="alert"
          className="max-w-40 text-right text-xs text-red-600 dark:text-red-400"
        >
          {state.error}
        </p>
      )}
    </form>
  );
}
