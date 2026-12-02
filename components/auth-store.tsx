"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type AuthStore = {
  /** Signed-in user's id, or null when signed out. */
  userId: string | null;
  email: string | null;
  /** True until the first session check finishes. */
  loading: boolean;
};

const AuthContext = createContext<AuthStore | null>(null);

/** Tracks who is signed in. The stores reload their data when this changes. */
export function AuthProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [state, setState] = useState<AuthStore>({
    userId: null,
    email: null,
    loading: true,
  });

  useEffect(() => {
    // Fires once with the current session, then on every sign-in and sign-out.
    // Only state is set here: Supabase calls inside this callback can deadlock.
    const { data } = createClient().auth.onAuthStateChange((_event, session) => {
      const userId = session?.user.id ?? null;
      const email = session?.user.email ?? null;
      setState((prev) =>
        prev.userId === userId && prev.email === email && !prev.loading
          ? prev // token refresh for the same user: nothing to reload
          : { userId, email, loading: false },
      );
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const store = useMemo(() => state, [state]);
  return <AuthContext.Provider value={store}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthStore {
  const store = useContext(AuthContext);
  if (!store) throw new Error("useAuth must be used inside AuthProvider");
  return store;
}
