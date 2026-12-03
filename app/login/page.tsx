"use client";

import { useEffect, useState } from "react";
import { LogIn, UserPlus } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

type Mode = "sign-in" | "sign-up";

const field =
  "mt-1 w-full rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-base text-heading placeholder:text-muted focus:border-green focus:outline-none";
const fieldLabel = "text-xs font-bold text-muted";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Set by /auth/callback when the email link could not sign the user in.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("confirmed")) {
      setNotice("Email confirmed. Sign in with your password.");
    }
  }, []);

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const supabase = createClient();

    if (mode === "sign-in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      // Full page load so the server sees the new session cookie.
      else window.location.assign("/today");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) setError(error.message);
      else if (data.session) window.location.assign("/today");
      else {
        // No session yet: the project requires the email to be confirmed.
        setNotice(`Check ${email} for a link to confirm your account.`);
        setMode("sign-in");
        setPassword("");
      }
    }
    setBusy(false);
  }

  const signingIn = mode === "sign-in";

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-10 pt-2">
      <h1 className="font-display text-3xl font-extrabold text-heading">
        {signingIn ? "Sign in" : "Create account"}
      </h1>
      <p className="text-sm font-bold text-muted">
        Your meals, daily log and targets are saved to your account.
      </p>

      <div
        role="group"
        aria-label="Sign in or create account"
        className="mt-5 grid grid-cols-2 gap-2"
      >
        {(["sign-in", "sign-up"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`min-h-11 rounded-full border px-4 text-sm font-extrabold ${
              mode === m
                ? "border-yellow-deep bg-yellow text-yellow-ink"
                : "border-line bg-surface text-heading"
            }`}
          >
            {m === "sign-in" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="card mt-4 grid gap-3 p-4">
        <label className="block">
          <span className={fieldLabel}>Email</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            autoComplete="email"
            required
            className={field}
          />
        </label>
        <label className="block">
          <span className={fieldLabel}>
            Password{signingIn ? "" : " (at least 6 characters)"}
          </span>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete={signingIn ? "current-password" : "new-password"}
            minLength={6}
            required
            className={field}
          />
        </label>

        <div aria-live="polite" className="grid gap-2 empty:hidden">
          {error && (
            <p className="rounded-xl bg-red-soft px-3 py-2 text-sm font-bold text-heading">
              {error}
            </p>
          )}
          {notice && (
            <p className="rounded-xl bg-green-soft px-3 py-2 text-sm font-bold text-heading">
              {notice}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="squish mb-1 flex items-center justify-center gap-1.5 rounded-full bg-green px-5 py-3 font-extrabold text-on-fill disabled:opacity-60"
        >
          {signingIn ? (
            <LogIn className="h-5 w-5" strokeWidth={2.5} />
          ) : (
            <UserPlus className="h-5 w-5" strokeWidth={2.5} />
          )}
          {busy ? "Please wait" : signingIn ? "Sign in" : "Create account"}
        </button>
      </form>
    </main>
  );
}
