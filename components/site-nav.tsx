"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarCheck,
  Home,
  Leaf,
  UserRound,
  Utensils,
} from "lucide-react";
import { useAuth } from "@/components/auth-store";
import { createClient } from "@/utils/supabase/client";

const tabs = [
  { href: "/", label: "Home", icon: Home },
  { href: "/today", label: "Today", icon: CalendarCheck },
  { href: "/meals", label: "Meals", icon: Utensils },
  { href: "/analysis", label: "Analysis", icon: BarChart3 },
  { href: "/profile", label: "Profile", icon: UserRound },
];

/** Top bar on every screen size. Tab links show here on desktop only. */
export function SiteHeader() {
  const pathname = usePathname();
  const { userId, email } = useAuth();

  async function signOut() {
    await createClient().auth.signOut();
    // Full page load so the server drops the session and stores start empty.
    window.location.assign("/");
  }

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3 md:py-5">
      <Link href="/" className="flex min-h-11 items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green text-on-fill shadow-[0_3px_0_var(--green-deep)]">
          <Leaf className="h-5 w-5" strokeWidth={2.5} />
        </span>
        <span className="font-display text-xl font-extrabold text-heading">
          Nutri Partner
        </span>
      </Link>

      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex gap-2">
          {tabs.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold ${
                    active
                      ? "border border-green-soft-line bg-green-soft text-green-deep dark:text-green"
                      : "border border-transparent text-muted hover:text-heading"
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.5} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {userId ? (
        <button
          type="button"
          onClick={signOut}
          title={email ?? undefined}
          className="min-h-11 rounded-full border border-line-strong bg-surface px-4 text-sm font-extrabold text-heading"
        >
          Sign out
        </button>
      ) : (
        <Link
          href="/login"
          className="squish flex min-h-11 items-center rounded-full bg-yellow px-4 text-sm font-extrabold text-yellow-ink [--slab:var(--yellow-deep)]"
        >
          Sign in
        </Link>
      )}
    </header>
  );
}

/** Bottom tab bar, phone only. */
export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/90 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex max-w-md pb-[env(safe-area-inset-bottom)]">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-extrabold ${
                  active ? "text-green-deep dark:text-green" : "text-muted"
                }`}
              >
                <Icon className="h-6 w-6" strokeWidth={2.5} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
