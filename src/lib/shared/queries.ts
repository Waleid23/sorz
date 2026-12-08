import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { PlanMember, SharedPlan } from "./split";

/** Columns to select for a SharedPlan, members included. */
export const SHARED_PLAN_COLUMNS =
  "id, subscription_id, split_type, members:plan_members(id, name, share_amount, status, paid_through_date)";

type Row = Omit<SharedPlan, "members"> & { members: PlanMember[] };

/**
 * All of the signed-in user's shared plans with their members, in the order
 * they were added (RLS returns only theirs), or `"error"` if the query
 * failed. Reads the session: render callers inside <Suspense>.
 */
export async function listSharedPlans(): Promise<SharedPlan[] | "error"> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shared_plans")
    .select(SHARED_PLAN_COLUMNS)
    .order("created_at", { referencedTable: "plan_members" })
    .returns<Row[]>();
  if (error) {
    console.error("listSharedPlans failed:", error.code, error.message);
    return "error";
  }
  return data;
}

/**
 * The shared plan for one subscription, `null` if it isn't shared (or isn't
 * the user's), or `"error"`.
 */
export async function getSharedPlan(
  subscriptionId: string,
): Promise<SharedPlan | null | "error"> {
  if (!z.uuid().safeParse(subscriptionId).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shared_plans")
    .select(SHARED_PLAN_COLUMNS)
    .eq("subscription_id", subscriptionId)
    .order("created_at", { referencedTable: "plan_members" })
    .maybeSingle<Row>();
  if (error) {
    console.error("getSharedPlan failed:", error.code, error.message);
    return "error";
  }
  return data;
}
