import { z } from "zod";
import { parsePrice } from "@/lib/subscriptions/schema";
import type { SplitType } from "./split";

/** Most people one plan can be split with (family plans top out around 6). */
export const MAX_MEMBERS = 20;

/** What the share form sends: one entry per member row, in order. */
export type SharedPlanInput = {
  split_type: string;
  /** Existing member ids; "" for someone just added. */
  ids: string[];
  names: string[];
  shares: string[];
};

export type SharedPlanData = {
  split_type: SplitType;
  members: { id: string | null; name: string; share_amount: number | null }[];
};

/** Error keys: "split_type", "members", or "name-<row>" / "share-<row>". */
export type SharedPlanErrors = Record<string, string>;

const idField = z.union([z.literal("").transform(() => null), z.uuid()]);

/**
 * Checks the share form against the subscription's `price`. Every member
 * needs a name; on a custom split each also needs an amount, and together
 * they can't cost more than the plan.
 */
export function parseSharedPlan(
  input: SharedPlanInput,
  price: number,
): { data: SharedPlanData } | { errors: SharedPlanErrors } {
  const errors: SharedPlanErrors = {};

  const split = z.enum(["equal", "custom"]).safeParse(input.split_type);
  if (!split.success) errors.split_type = "Choose how to split it.";
  const custom = split.data === "custom";

  const rows = input.names.length;
  if (rows === 0) errors.members = "Add at least one person to split with.";
  if (rows > MAX_MEMBERS)
    errors.members = `You can split a plan with up to ${MAX_MEMBERS} people.`;
  if (input.ids.length !== rows || input.shares.length !== rows) {
    return { errors: { members: "Something went wrong. Please try again." } };
  }

  const members: SharedPlanData["members"] = [];
  let sharesCents = 0;
  for (let i = 0; i < rows; i++) {
    const id = idField.safeParse(input.ids[i]);
    if (!id.success) {
      return { errors: { members: "Something went wrong. Please try again." } };
    }
    const name = input.names[i].trim();
    if (!name) errors[`name-${i}`] = "Enter their name.";
    else if (name.length > 100)
      errors[`name-${i}`] = "Keep it under 100 characters.";

    let share_amount: number | null = null;
    if (custom) {
      const raw = input.shares[i].trim();
      const amount = parsePrice(raw);
      if (!raw) errors[`share-${i}`] = "Enter what they pay.";
      else if (Number.isNaN(amount))
        errors[`share-${i}`] = "Enter an amount like 4.99.";
      else {
        share_amount = amount;
        sharesCents += Math.round(amount * 100);
      }
    }
    members.push({ id: id.data, name, share_amount });
  }

  if (custom && !errors.members && sharesCents > Math.round(price * 100)) {
    errors.members = "Their shares add up to more than the plan costs.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { split_type: split.data!, members } };
}
