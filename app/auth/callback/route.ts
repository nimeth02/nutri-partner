import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

/**
 * The link in the confirmation email lands here. Swaps its code for a session.
 *
 * The redirects are relative paths on purpose. Behind a hosting proxy the host
 * in request.url can be the internal one (localhost:3000), and a phone cannot
 * open that.
 */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  let signedIn = false;

  if (code) {
    const supabase = createClient(await cookies());
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    signedIn = !error;
  }
  // Email is confirmed even when the swap fails (e.g. link opened in another
  // browser), so the user can sign in with their password.
  redirect(signedIn ? "/today" : "/login?confirmed=1");
}
