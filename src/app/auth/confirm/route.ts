import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Landing page for the sign-up confirmation email.
 *
 * Supabase's default email links to Supabase first, which confirms the email
 * and then redirects here with a one-time `code`. Exchanging the code for a
 * login session only works in the browser that signed up (it holds the other
 * half of the code in a cookie). Tapping the link in a mail app or another
 * browser fails that step, but the email is already confirmed by then, so
 * the login page says so instead of calling the link broken.
 *
 * Also accepts `token_hash` and `type` (Supabase's other email link format),
 * which confirms and logs in from any browser.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const supabase = await createClient();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) return NextResponse.redirect(`${origin}/`);
    return NextResponse.redirect(`${origin}/login?confirm=failed`);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
    // Supabase only sends a code after confirming the email.
    return NextResponse.redirect(`${origin}/login?confirm=done`);
  }

  // No code: Supabase couldn't confirm it (e.g. the link expired or was used).
  return NextResponse.redirect(`${origin}/login?confirm=failed`);
}
