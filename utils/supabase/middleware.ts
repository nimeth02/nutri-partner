import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Pages that need a signed-in user. Others are public. */
const privatePaths = ["/today", "/meals", "/analysis", "/profile"];

// Called from proxy.ts on every matched request to keep the auth session fresh.
export const updateSession = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    supabaseUrl!,
    supabaseKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    },
  );

  // Refreshes an expired session and writes the new cookies onto the response.
  // Do not run code between createServerClient and this call.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  // Optimistic check only: row level security in the database is what
  // actually protects the data.
  const needsUser = privatePaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  if (needsUser && !signedIn) return redirectTo("/login");
  if (pathname === "/login" && signedIn) return redirectTo("/today");

  return supabaseResponse;

  /** Redirect that keeps any refreshed session cookies. */
  function redirectTo(path: string) {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const response = NextResponse.redirect(url);
    supabaseResponse.cookies
      .getAll()
      .forEach((cookie) => response.cookies.set(cookie));
    return response;
  }
};
