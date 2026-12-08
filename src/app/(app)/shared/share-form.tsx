"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { formatMoney } from "@/lib/format";
import type {
  MemberRowValues,
  SharedPlanFormState,
} from "@/lib/shared/actions";
import { MAX_MEMBERS } from "@/lib/shared/schema";
import { splitPlan, type SplitType } from "@/lib/shared/split";
import { parsePrice } from "@/lib/subscriptions/schema";

type Row = MemberRowValues & { key: number };

const inputClass =
  "h-12 w-full rounded-xl border border-zinc-300 bg-white px-3 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 aria-invalid:border-red-500 dark:border-zinc-700 dark:bg-zinc-900";

const SPLITS: { value: SplitType; label: string }[] = [
  { value: "equal", label: "Evenly" },
  { value: "custom", label: "Custom amounts" },
];

const EMPTY: MemberRowValues = { id: "", name: "", share: "" };

/** Live "who pays what", so the split is clear before saving. */
function SplitPreview({
  price,
  currency,
  splitType,
  rows,
}: {
  price: number;
  currency: string;
  splitType: SplitType;
  rows: Row[];
}) {
  if (rows.length === 0) return null;
  const members = rows.map((r) => ({
    id: String(r.key),
    name: r.name,
    share_amount: splitType === "custom" ? parsePrice(r.share || "0") : null,
    status: "owes" as const,
    paid_through_date: null,
  }));
  if (members.some((m) => Number.isNaN(m.share_amount))) return null;
  const split = splitPlan(price, { split_type: splitType, members });
  const theirs = split.members.reduce((sum, m) => sum + m.share, 0);
  const over = splitType === "custom" && theirs - price > 0.004;

  return (
    <div
      aria-live="polite"
      className="rounded-xl bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900"
    >
      {over ? (
        <p className="font-medium text-red-700 dark:text-red-300">
          Their shares add up to {formatMoney(theirs, currency)}, more than the
          plan&apos;s {formatMoney(price, currency)}.
        </p>
      ) : (
        <p>
          You pay{" "}
          <span className="font-semibold tabular-nums">
            {formatMoney(split.yours, currency)}
          </span>
          {splitType === "equal" ? (
            <>
              , {rows.length === 1 ? "they pay" : "each of them pays"}{" "}
              <span className="font-semibold tabular-nums">
                {formatMoney(split.members[0].share, currency)}
              </span>
              {split.yours !== split.members[0].share &&
                " (you cover the extra cents)"}
              .
            </>
          ) : (
            "."
          )}
        </p>
      )}
    </div>
  );
}

/**
 * Split a subscription with friends: who's on it, and evenly or custom
 * amounts. `action` is `saveSharedPlan` with the subscription id bound.
 */
export function ShareForm({
  action,
  price,
  currency,
  initialSplit,
  initialMembers,
  submitLabel,
}: {
  action: (
    state: SharedPlanFormState,
    formData: FormData,
  ) => Promise<SharedPlanFormState>;
  price: number;
  currency: string;
  initialSplit: SplitType;
  initialMembers: MemberRowValues[];
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [splitType, setSplitType] = useState<SplitType>(initialSplit);
  // Row keys (also used in element ids) count up from 0 in order, so the
  // server and browser render the same ids.
  const [rows, setRows] = useState<Row[]>(() =>
    (initialMembers.length > 0 ? initialMembers : [EMPTY]).map((m, i) => ({
      ...m,
      key: i,
    })),
  );
  const nextKey = useRef(rows.length);
  // Row errors are keyed by row (not position) so they stay with the right
  // person when someone else is removed, and clear when that row is edited.
  const [rowErrors, setRowErrors] = useState<
    Record<number, { name?: string; share?: string }>
  >({});
  const [listError, setListError] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const focusRowRef = useRef<number | null>(null);

  // After a failed save, show each problem next to its row and jump to the first one.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    const errors = state.errors ?? {};
    const byRow: typeof rowErrors = {};
    rows.forEach((row, i) => {
      const name = errors[`name-${i}`];
      const share = errors[`share-${i}`];
      if (name || share) byRow[row.key] = { name, share };
    });
    setRowErrors(byRow);
    setListError(errors.members ?? errors.split_type);
  }
  useEffect(() => {
    if (!state.errors) return;
    const first = formRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    (
      first ?? formRef.current?.querySelector<HTMLElement>("#members-error")
    )?.scrollIntoView({ block: "center", behavior: "smooth" });
    first?.focus({ preventScroll: true });
  }, [state]);

  // Move focus to a newly added row's name field.
  useEffect(() => {
    if (focusRowRef.current === null) return;
    formRef.current
      ?.querySelector<HTMLInputElement>(`#member-name-${focusRowRef.current}`)
      ?.focus();
    focusRowRef.current = null;
  }, [rows]);

  function update(key: number, change: Partial<MemberRowValues>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...change } : r)));
    setRowErrors((errs) => {
      if (!errs[key]) return errs;
      const field = "name" in change ? "name" : "share";
      return { ...errs, [key]: { ...errs[key], [field]: undefined } };
    });
  }

  function addRow() {
    const row = { ...EMPTY, key: nextKey.current++ };
    focusRowRef.current = row.key;
    setRows((rs) => [...rs, row]);
    setListError(undefined);
  }

  function removeRow(key: number) {
    setRows((rs) => rs.filter((r) => r.key !== key));
    setListError(undefined);
    addButtonRef.current?.focus();
  }

  // Switching to custom starts everyone at the even amount, ready to tweak.
  function chooseSplit(value: SplitType) {
    if (value === "custom" && splitType === "equal") {
      const even = splitPlan(price, {
        split_type: "equal",
        members: rows.map(() => ({
          id: "",
          name: "",
          share_amount: null,
          status: "owes",
          paid_through_date: null,
        })),
      }).members;
      setRows((rs) =>
        rs.map((r, i) =>
          r.share ? r : { ...r, share: even[i].share.toFixed(2) },
        ),
      );
    }
    setSplitType(value);
  }

  // React resets a form after its action runs, which would undo the rows;
  // submitting by hand skips that, like the subscription form.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  const custom = splitType === "custom";

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submit}
      className="flex flex-col gap-5"
      noValidate
    >
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">How to split it</legend>
        <div className="grid grid-cols-2 gap-2">
          {SPLITS.map((option) => (
            <label key={option.value} className="relative">
              <input
                type="radio"
                name="split_type"
                value={option.value}
                checked={splitType === option.value}
                onChange={() => chooseSplit(option.value)}
                className="peer sr-only"
              />
              <span className="flex h-12 cursor-pointer items-center justify-center rounded-xl border border-zinc-300 text-base font-medium peer-checked:border-indigo-600 peer-checked:bg-indigo-50 peer-checked:text-indigo-700 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 dark:border-zinc-700 dark:peer-checked:border-indigo-400 dark:peer-checked:bg-indigo-950/50 dark:peer-checked:text-indigo-300">
                {option.label}
              </span>
            </label>
          ))}
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          {custom
            ? "Enter what each person pays you. You pay the rest."
            : "Split between you and everyone below."}
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1.5 text-sm font-medium">
          Who you split it with
        </legend>
        <ul className="flex flex-col gap-3">
          {rows.map((row, i) => {
            const errs = rowErrors[row.key] ?? {};
            const nameId = `member-name-${row.key}`;
            const shareId = `member-share-${row.key}`;
            return (
              <li key={row.key} className="flex flex-col gap-1">
                <div className="flex items-start gap-2">
                  <input type="hidden" name="member_id" value={row.id} />
                  <label htmlFor={nameId} className="sr-only">
                    Person {i + 1} name
                  </label>
                  <input
                    id={nameId}
                    name="member_name"
                    type="text"
                    placeholder="Name"
                    autoComplete="off"
                    autoCapitalize="words"
                    maxLength={100}
                    value={row.name}
                    onChange={(e) => update(row.key, { name: e.target.value })}
                    aria-invalid={errs.name ? true : undefined}
                    aria-describedby={errs.name ? `${nameId}-error` : undefined}
                    className={`${inputClass} min-w-0 flex-1`}
                  />
                  {custom ? (
                    <div className="relative w-28 shrink-0">
                      <label htmlFor={shareId} className="sr-only">
                        What {row.name.trim() || `person ${i + 1}`} pays
                      </label>
                      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-zinc-600 dark:text-zinc-400">
                        $
                      </span>
                      <input
                        id={shareId}
                        name="member_share"
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        autoComplete="off"
                        value={row.share}
                        onChange={(e) =>
                          update(row.key, { share: e.target.value })
                        }
                        aria-invalid={errs.share ? true : undefined}
                        aria-describedby={
                          errs.share ? `${shareId}-error` : undefined
                        }
                        className={`${inputClass} pl-7 tabular-nums`}
                      />
                    </div>
                  ) : (
                    <input
                      type="hidden"
                      name="member_share"
                      value={row.share}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    aria-label={`Remove ${row.name.trim() || `person ${i + 1}`}`}
                    className="flex size-12 shrink-0 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-200 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-red-400"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="size-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </div>
                {errs.name && (
                  <p
                    id={`${nameId}-error`}
                    className="text-sm text-red-600 dark:text-red-400"
                  >
                    {errs.name}
                  </p>
                )}
                {errs.share && (
                  <p
                    id={`${shareId}-error`}
                    className="text-sm text-red-600 dark:text-red-400"
                  >
                    {errs.share}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {rows.length < MAX_MEMBERS && (
          <button
            ref={addButtonRef}
            type="button"
            onClick={addRow}
            className="flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 text-base font-medium text-indigo-700 hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-zinc-700 dark:text-indigo-300 dark:hover:bg-zinc-900"
          >
            <span aria-hidden="true" className="text-xl leading-none">
              +
            </span>
            Add a person
          </button>
        )}
        {listError && (
          <p
            id="members-error"
            role="alert"
            className="text-sm text-red-600 dark:text-red-400"
          >
            {listError}
          </p>
        )}
      </fieldset>

      <SplitPreview
        price={price}
        currency={currency}
        splitType={splitType}
        rows={rows}
      />

      <div aria-live="polite" className="empty:hidden">
        {state.formError && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
            {state.formError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <button
          type="submit"
          disabled={pending}
          className="h-12 rounded-xl bg-indigo-600 text-base font-semibold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-60"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link
          href="/shared"
          className="flex h-12 items-center justify-center rounded-xl text-base font-medium text-zinc-600 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:bg-zinc-900"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
