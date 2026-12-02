"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-store";
import { useFoods } from "@/components/food-store";
import { NutrientPanel } from "@/components/nutrient-panel";
import { useProfile } from "@/components/profile-store";
import {
  entryColumns,
  isoDay,
  newEntry,
  slots,
  type Entry,
  type SlotId,
} from "@/lib/log";
import { addNutrients, type Nutrients } from "@/lib/nutrients";
import { createClient } from "@/utils/supabase/client";

const sum = (entries: Entry[]) => entries.reduce((t, e) => t + e.kcal, 0);

const dayLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "short",
});

export default function TodayPage() {
  const { userId } = useAuth();
  const { foods } = useFoods();
  const goal = useProfile().profile.kcalGoal;
  // The day shown is fixed when the page opens, in the device time zone.
  const [now] = useState(() => new Date());
  const day = isoDay(now);
  const [log, setLog] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [active, setActive] = useState<SlotId>("breakfast");
  const [foodId, setFoodId] = useState("");
  const [qty, setQty] = useState("1");

  // Load everything logged today from the log_entries table.
  useEffect(() => {
    if (!userId) return;
    let current = true;
    createClient()
      .from("log_entries")
      .select(entryColumns)
      .eq("eaten_on", day)
      .order("created_at")
      .then(({ data, error }) => {
        if (!current) return;
        setLog((data ?? []) as Entry[]);
        setError(error?.message ?? "");
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [userId, day]);

  const slot = slots.find((s) => s.id === active)!;
  const inSlot = (id: SlotId) => log.filter((e) => e.meal === id);
  const entries = inSlot(active);
  const eaten = sum(log);
  const left = goal - eaten;
  const nutrientTotals = log.reduce<Nutrients>(
    (t, e) => addNutrients(t, e.nutrients),
    {},
  );

  async function addEntry(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const food = foods.find((f) => String(f.id) === foodId);
    const amount = Number(qty);
    if (!food || !Number.isFinite(amount) || amount <= 0) return;
    const { data, error } = await createClient()
      .from("log_entries")
      .insert(newEntry(food, amount, active, day))
      .select(entryColumns)
      .single();
    setError(error?.message ?? "");
    if (error) return;
    setLog((prev) => [...prev, data as Entry]);
    setFoodId("");
    setQty("1");
  }

  async function removeEntry(id: number) {
    const { error } = await createClient()
      .from("log_entries")
      .delete()
      .eq("id", id);
    setError(error?.message ?? "");
    if (!error) setLog((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-10 pt-2">
      <p className="text-sm font-bold text-muted" suppressHydrationWarning>
        {dayLabel.format(now)}
      </p>
      <h1 className="font-display text-3xl font-extrabold text-heading">
        Today
      </h1>

      {/* Day total */}
      <section
        aria-label="Calories today"
        className="mt-4 rounded-[20px] bg-green p-5 text-on-fill shadow-[0_5px_0_var(--green-deep)]"
      >
        <div className="flex items-baseline justify-between">
          <p className="font-display text-3xl font-extrabold">
            {Math.abs(left).toLocaleString()}
            <span className="text-base font-bold">
              {" "}
              kcal {left >= 0 ? "left" : "over"}
            </span>
          </p>
          <p className="text-sm font-bold opacity-90">
            {eaten.toLocaleString()} of {goal.toLocaleString()}
          </p>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-yellow transition-[width]"
            style={{ width: `${Math.min((eaten / goal) * 100, 100)}%` }}
          />
        </div>
      </section>

      {/* Meal slots */}
      <div
        role="tablist"
        aria-label="Meal"
        className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-6 sm:px-0"
      >
        {slots.map((s) => {
          const selected = s.id === active;
          const total = sum(inSlot(s.id));
          return (
            <button
              key={s.id}
              role="tab"
              id={`tab-${s.id}`}
              aria-selected={selected}
              aria-controls="meal-panel"
              onClick={() => setActive(s.id)}
              className={`flex min-w-[6.5rem] shrink-0 flex-col items-center gap-0.5 rounded-2xl border px-3 py-3 text-sm font-extrabold sm:min-w-0 ${
                selected
                  ? "border-yellow-deep bg-yellow text-yellow-ink shadow-[0_4px_0_var(--yellow-deep)]"
                  : "border-line bg-surface text-heading shadow-[0_4px_0_var(--line)]"
              }`}
            >
              <span className="text-xl" aria-hidden="true">
                {s.emoji}
              </span>
              <span className="whitespace-nowrap">{s.label}</span>
              <span
                className={`text-xs font-bold ${
                  selected ? "text-yellow-ink/80" : "text-muted"
                }`}
              >
                {inSlot(s.id).length === 0 ? "Empty" : `${total} kcal`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected meal */}
      <section
        role="tabpanel"
        id="meal-panel"
        aria-labelledby={`tab-${active}`}
        className="card mt-5"
      >
        <div className="flex items-baseline justify-between border-b border-line p-4">
          <h2 className="font-display text-xl font-extrabold text-heading">
            {slot.label}
            {slot.time && (
              <span className="ml-2 text-sm font-bold text-muted">
                {slot.time}
              </span>
            )}
          </h2>
          <p className="font-display font-bold text-heading">
            {sum(entries)}
            <span className="text-xs font-bold text-muted"> kcal</span>
          </p>
        </div>

        {entries.length === 0 ? (
          <p className="p-4 text-muted">
            {loading ? "Loading..." : "Nothing logged yet. Add food below."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-heading">
                    {entry.name}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {entry.qty} × {entry.portion}
                  </p>
                </div>
                <p className="font-display font-bold text-heading">
                  {entry.kcal}
                  <span className="text-xs font-bold text-muted"> kcal</span>
                </p>
                <button
                  onClick={() => removeEntry(entry.id)}
                  aria-label={`Remove ${entry.name}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-red-soft hover:text-red"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {error && (
          <p
            role="alert"
            className="mx-4 mb-4 rounded-xl bg-red-soft px-3 py-2 text-sm font-bold text-heading"
          >
            {error}
          </p>
        )}

        <form
          onSubmit={addEntry}
          className="grid gap-3 border-t border-line p-4 sm:grid-cols-[1fr_8rem_auto] sm:items-end"
        >
          <label className="block min-w-0">
            <span className="text-xs font-bold text-muted">Food</span>
            <select
              value={foodId}
              onChange={(e) => setFoodId(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-base text-heading focus:border-green focus:outline-none"
            >
              <option value="">Choose a saved meal</option>
              {foods.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} · {f.portion} · {f.kcal} kcal
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-bold text-muted">Portions</span>
            <input
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              type="number"
              inputMode="decimal"
              min="0.25"
              step="0.25"
              required
              className="mt-1 w-full rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-base text-heading placeholder:text-muted focus:border-green focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="squish mb-1 flex items-center justify-center gap-1.5 rounded-full bg-green px-5 py-2.5 font-extrabold text-on-fill"
          >
            <Plus className="h-5 w-5" strokeWidth={3} />
            Add
          </button>
        </form>
        <p className="border-t border-line px-4 py-3 text-xs text-muted">
          Food not in the list? Add it on the{" "}
          <Link href="/meals" className="font-bold text-heading underline">
            Meals
          </Link>{" "}
          tab first.
        </p>
      </section>

      <NutrientPanel
        title="Nutrients today"
        note="Total from everything logged today, against daily targets"
        totals={nutrientTotals}
      />
    </main>
  );
}
