"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { todayISO } from "@/lib/renewals";
import type { BillingCycle } from "@/lib/costs";
import { parseSharedPlan, type SharedPlanErrors } from "./schema";
import { paidThroughDate } from "./split";

/** A member row as typed, so the form can show it again after an error. */
export type MemberRowValues = { id: string; name: string; share: string };

export type SharedPlanFormState = {
  errors?: SharedPlanErrors;
  formError?: string;
  values?: { split_type: string; members: MemberRowValues[] };
};

export type ActionResult = { error?: string };

const isId = (id: unknown): id is string => z.uuid().safeParse(id).success;
const strings = (formData: FormData, key: string) =>
  formData.getAll(key).map(String);

/**
 * Saves the share form for a subscription: creates its shared plan if it
 * has none, then adds, renames and removes members to match the form.
 * Payment status of members who stay is kept. Bind the subscription id
 * first: `saveSharedPlan.bind(null, id)`.
 */
export async function saveSharedPlan(
  subscriptionId: string,
  _prev: SharedPlanFormState,
  formData: FormData,
): Promise<SharedPlanFormState> {
  const input = {
    split_type: String(formData.get("split_type") ?? ""),
    ids: strings(formData, "member_id"),
    names: strings(formData, "member_name"),
    shares: strings(formData, "member_share"),
  };
  const values = {
    split_type: input.split_type,
    members: input.names.map((name, i) => ({
      id: input.ids[i] ?? "",
      name,
      share: input.shares[i] ?? "",
    })),
  };
  const failed = (formError: string) => ({ formError, values });

  if (!isId(subscriptionId)) return failed("This subscription doesn't exist.");
  const { supabase } = await requireUser();

  const { data: sub, error: subError } = await supabase
    .from("subscriptions")
    .select("price")
    .eq("id", subscriptionId)
    .maybeSingle<{ price: number }>();
  if (subError) {
    console.error(
      "saveSharedPlan load failed:",
      subError.code,
      subError.message,
    );
    return failed("Couldn't save. Please try again.");
  }
  if (!sub) return failed("This subscription no longer exists.");

  const parsed = parseSharedPlan(input, sub.price);
  if ("errors" in parsed) return { errors: parsed.errors, values };
  const { split_type, members } = parsed.data;

  // Several steps without a transaction: if one fails, saving again
  // finishes the job, since each step only moves toward what the form says.
  const { data: plan, error: planError } = await supabase
    .from("shared_plans")
    .upsert(
      { subscription_id: subscriptionId, split_type },
      { onConflict: "subscription_id" },
    )
    .select("id")
    .single<{ id: string }>();
  if (planError) {
    console.error(
      "saveSharedPlan plan failed:",
      planError.code,
      planError.message,
    );
    return failed("Couldn't save. Please try again.");
  }

  const kept = members.filter((m) => m.id !== null);
  let removal = supabase
    .from("plan_members")
    .delete()
    .eq("shared_plan_id", plan.id);
  if (kept.length > 0) {
    removal = removal.not("id", "in", `(${kept.map((m) => m.id).join(",")})`);
  }
  const { error: removeError } = await removal;
  if (removeError) {
    console.error(
      "saveSharedPlan remove failed:",
      removeError.code,
      removeError.message,
    );
    return failed("Couldn't save. Please try again.");
  }

  for (const m of kept) {
    const { error } = await supabase
      .from("plan_members")
      .update({ name: m.name, share_amount: m.share_amount })
      .eq("id", m.id!)
      .eq("shared_plan_id", plan.id);
    if (error) {
      console.error("saveSharedPlan update failed:", error.code, error.message);
      return failed("Couldn't save. Please try again.");
    }
  }

  const added = members.filter((m) => m.id === null);
  if (added.length > 0) {
    const { error } = await supabase.from("plan_members").insert(
      added.map((m) => ({
        shared_plan_id: plan.id,
        name: m.name,
        share_amount: m.share_amount,
      })),
    );
    if (error) {
      console.error("saveSharedPlan insert failed:", error.code, error.message);
      return failed("Couldn't save. Please try again.");
    }
  }

  redirect("/shared?saved=1");
}

/** Stops sharing a subscription: deletes its plan and, with it, the members. */
export async function stopSharing(
  subscriptionId: string,
): Promise<ActionResult> {
  if (!isId(subscriptionId)) return { error: "This plan doesn't exist." };
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("shared_plans")
    .delete()
    .eq("subscription_id", subscriptionId);
  if (error) {
    console.error("stopSharing failed:", error.code, error.message);
    return { error: "Couldn't stop sharing. Please try again." };
  }
  redirect("/shared?stopped=1");
}

type MemberWithSub = {
  id: string;
  plan: {
    sub: { billing_cycle: BillingCycle; next_billing_date: string };
  } | null;
};

/**
 * Marks a member as paid up to the plan's next charge (`paid` true), or as
 * owing again (`paid` false). Refreshes the page in place. Bind both
 * arguments: `setMemberPaid.bind(null, id, true)`.
 */
export async function setMemberPaid(
  memberId: string,
  paid: boolean,
): Promise<ActionResult> {
  if (!isId(memberId) || typeof paid !== "boolean") {
    return { error: "Something went wrong. Please try again." };
  }
  const { supabase } = await requireUser();

  let changes: { status: "paid" | "owes"; paid_through_date: string | null };
  if (paid) {
    const { data: member, error } = await supabase
      .from("plan_members")
      .select(
        "id, plan:shared_plans(sub:subscriptions(billing_cycle, next_billing_date))",
      )
      .eq("id", memberId)
      .maybeSingle<MemberWithSub>();
    if (error) {
      console.error("setMemberPaid load failed:", error.code, error.message);
      return { error: "Couldn't save that. Please try again." };
    }
    if (!member?.plan)
      return { error: "This person is no longer on the plan." };
    changes = {
      status: "paid",
      paid_through_date: paidThroughDate(member.plan.sub, todayISO()),
    };
  } else {
    changes = { status: "owes", paid_through_date: null };
  }

  const { data, error } = await supabase
    .from("plan_members")
    .update(changes)
    .eq("id", memberId)
    .select("id");
  if (error) {
    console.error("setMemberPaid failed:", error.code, error.message);
    return { error: "Couldn't save that. Please try again." };
  }
  if (data.length === 0)
    return { error: "This person is no longer on the plan." };
  refresh();
  return {};
}
