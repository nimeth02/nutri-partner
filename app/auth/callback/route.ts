import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

/** The link in the confirmation email lands here. Swaps its code for a session. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = createClient(await cookies());
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/today`);
  }
  // Email is confirmed even when the swap fails (e.g. link opened in another
  // browser), so the user can sign in with their password.
  return NextResponse.redirect(`${origin}/login?confirmed=1`);
}
