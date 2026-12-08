import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * For Server Actions: they can be called directly, so re-check the session
 * instead of relying on the page being protected. Sends a signed-out caller
 * to the login page. RLS also limits every query to the user's own rows.
 */
export async function requireUser() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) redirect("/login");
  return { supabase, userId };
}
