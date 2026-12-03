"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-store";
import { NutrientPanel } from "@/components/nutrient-panel";
import { useProfile } from "@/components/profile-store";
import { daysBefore, entryColumns, isoDay, slots, type Entry } from "@/lib/log";
import { addNutrients, nutrients, type Nutrients } from "@/lib/nutrients";
import { createClient } from "@/utils/supabase/client";

/** Days shown, ending today. */
const span = 7;

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

// Macro order is fixed: the chart colors were validated in this order.
const macroParts = (carbs: number, fat: number, protein: number) => [
  { name: "Carbs", grams: carbs, kcal: carbs * 4, fill: "bg-chart-carbs", ink: "text-[#0c1310]" },
  { name: "Fat", grams: fat, kcal: fat * 9, fill: "bg-chart-fat", ink: "text-white" },
  { name: "Protein", grams: protein, kcal: protein * 4, fill: "bg-chart-protein", ink: "text-white" },
];
const yTicks = [0, 1000, 2000];
const pct = (value: number, max: number) => `${(value / max) * 100}%`;

const tip =
  "pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-heading px-2 py-1 text-xs font-bold text-surface opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100";

function StatTile({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="card p-4">
      <p className="text-xs font-bold text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-heading">{value}</p>
      <p className="text-xs text-muted">{note}</p>
    </div>
  );
}

export default function AnalysisPage() {
  const { userId } = useAuth();
  const goal = useProfile().profile.kcalGoal;
  // The range is fixed when the page opens, in the device time zone.
  const [now] = useState(() => new Date());
  const from = isoDay(daysBefore(now, span - 1));
  const [log, setLog] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load the log for the whole range from the log_entries table.
  useEffect(() => {
    if (!userId) return;
    let current = true;
    createClient()
      .from("log_entries")
      .select(entryColumns)
      .gte("eaten_on", from)
      .lte("eaten_on", isoDay(now))
      .then(({ data, error }) => {
        if (!current) return;
        setLog((data ?? []) as Entry[]);
        setError(error?.message ?? "");
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [userId, from, now]);

  // One row per calendar day, oldest first. Days with nothing logged stay 0.
  const days = Array.from({ length: span }, (_, i) => {
    const date = daysBefore(now, span - 1 - i);
    const entries = log.filter((e) => e.eaten_on === isoDay(date));
    const totals = entries.reduce<Nutrients>(
      (t, e) => addNutrients(t, e.nutrients),
      {},
    );
    return {
      day: weekday.format(date),
      date: dayMonth.format(date),
      logged: entries.length > 0,
      kcal: entries.reduce((t, e) => t + e.kcal, 0),
      carbs: Math.round(totals.carbs ?? 0),
      protein: Math.round(totals.protein ?? 0),
      fat: Math.round(totals.fat ?? 0),
      totals,
    };
  });

  // Averages cover only days with something logged, so empty days do not
  // pull them down.
  const loggedDays = days.filter((d) => d.logged);
  const perDay = (total: number) =>
    loggedDays.length === 0 ? 0 : total / loggedDays.length;
  const avgKcal = Math.round(perDay(loggedDays.reduce((t, d) => t + d.kcal, 0)));
  const sumNutrients = loggedDays.reduce<Nutrients>(
    (t, d) => addNutrients(t, d.totals),
    {},
  );
  const avgNutrients: Nutrients = {};
  for (const n of nutrients) {
    const total = sumNutrients[n.id];
    if (total) avgNutrients[n.id] = perDay(total);
  }
  const avgProtein = Math.round(avgNutrients.protein ?? 0);
  const macroKcal = macroParts(
    Math.round(avgNutrients.carbs ?? 0),
    Math.round(avgNutrients.fat ?? 0),
    avgProtein,
  );
  const macroTotal = macroKcal.reduce((t, m) => t + m.kcal, 0);
  const mealAverages = slots.map((s) => ({
    name: s.label,
    kcal: Math.round(
      perDay(log.filter((e) => e.meal === s.id).reduce((t, e) => t + e.kcal, 0)),
    ),
  }));
  const pastDays = [...loggedDays].reverse(); // newest first
  const daysOnGoal = loggedDays.filter((d) => d.kcal <= goal).length;

  // Chart top grows to fit the goal and the highest day.
  const yMax = Math.max(
    2500,
    Math.ceil(Math.max(goal, ...days.map((d) => d.kcal)) / 500) * 500,
  );
  const mealMax = Math.max(1, ...mealAverages.map((m) => m.kcal));

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-10 pt-2">
      <p className="text-sm font-bold text-muted" suppressHydrationWarning>
        Last {span} days · {days[0].date} to {days[span - 1].date}
      </p>
      <h1 className="font-display text-3xl font-extrabold text-heading">
        Analysis
      </h1>

      {(error || loading || loggedDays.length === 0) && (
        <p
          role="status"
          className={`mt-4 rounded-xl px-3 py-2 text-sm font-bold text-heading ${
            error ? "bg-red-soft" : "bg-sunk"
          }`}
        >
          {error
            ? `Could not load your log: ${error}`
            : loading
              ? "Loading..."
              : "Nothing logged in this period. Add food on the Today tab."}
        </p>
      )}

      <section
        aria-label="Summary"
        className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <StatTile
          label="Average per logged day"
          value={`${avgKcal.toLocaleString()} kcal`}
          note={`Goal ${goal.toLocaleString()} kcal`}
        />
        <StatTile
          label="Days within goal"
          value={`${daysOnGoal} of ${loggedDays.length}`}
          note="Logged days at or under goal"
        />
        <StatTile
          label="Average protein"
          value={`${avgProtein} g`}
          note="Per logged day"
        />
        <StatTile
          label="Days logged"
          value={`${loggedDays.length} of ${span}`}
          note="Days with any food logged"
        />
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Calories per day */}
        <section aria-labelledby="kcal-title" className="card p-4 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="kcal-title"
              className="font-display text-xl font-extrabold text-heading"
            >
              Calories per day
            </h2>
            <p className="flex items-center gap-2 text-xs font-bold text-muted">
              <span className="inline-block w-5 border-t-2 border-heading" />
              Goal {goal.toLocaleString()} kcal
            </p>
          </div>

          <div className="mt-6 flex">
            <div className="relative h-52 w-11 shrink-0 text-xs tabular-nums text-muted">
              {yTicks.map((t) => (
                <span
                  key={t}
                  className="absolute right-2 translate-y-1/2"
                  style={{ bottom: pct(t, yMax) }}
                >
                  {t.toLocaleString()}
                </span>
              ))}
            </div>

            <div className="relative h-52 flex-1">
              {yTicks.map((t) => (
                <span
                  key={t}
                  className="absolute inset-x-0 border-t border-line"
                  style={{ bottom: pct(t, yMax) }}
                />
              ))}

              <div className="absolute inset-0 flex">
                {days.map((d, i) => (
                  <button
                    key={d.date}
                    type="button"
                    aria-label={`${d.day} ${d.date}: ${d.kcal.toLocaleString()} kcal`}
                    className="group relative flex flex-1 items-end justify-center rounded-md focus:outline-none focus-visible:bg-sunk"
                  >
                    <span
                      className="w-6 max-w-[60%] rounded-t bg-chart-protein group-hover:brightness-110"
                      style={{ height: pct(d.kcal, yMax) }}
                    />
                    {/* Labels of the outer bars open inwards, so none
                        runs past the edge of a phone screen. */}
                    <span
                      className={`${tip} ${
                        i < 2
                          ? "left-0"
                          : i >= span - 2
                            ? "right-0"
                            : "left-1/2 -translate-x-1/2"
                      }`}
                      style={{ bottom: `calc(${pct(d.kcal, yMax)} + 6px)` }}
                    >
                      {d.date} · {d.kcal.toLocaleString()} kcal
                    </span>
                  </button>
                ))}
              </div>

              <span
                className="pointer-events-none absolute inset-x-0 border-t-2 border-heading"
                style={{ bottom: pct(goal, yMax) }}
              />
            </div>
          </div>

          <div className="ml-11 mt-2 flex text-xs font-bold text-muted">
            {days.map((d) => (
              <span key={d.date} className="flex-1 text-center">
                {d.day}
              </span>
            ))}
          </div>
        </section>

        {/* Macro split */}
        <section aria-labelledby="macro-title" className="card p-4">
          <h2
            id="macro-title"
            className="font-display text-xl font-extrabold text-heading"
          >
            Where calories come from
          </h2>
          <p className="text-xs text-muted">Daily average, share of calories</p>

          <div className="relative mt-5 flex h-7 gap-0.5">
            {macroKcal.map((m) => {
              const share =
                macroTotal === 0 ? 0 : Math.round((m.kcal / macroTotal) * 100);
              return (
                <button
                  key={m.name}
                  type="button"
                  aria-label={`${m.name}: ${m.grams} g, ${m.kcal} kcal, ${share}% of calories`}
                  style={{ flexGrow: m.kcal }}
                  className={`group basis-0 rounded pl-2 text-left text-xs font-extrabold leading-7 focus:outline-none focus-visible:ring-2 focus-visible:ring-heading ${m.fill} ${m.ink}`}
                >
                  {share}%
                  <span className={`${tip} bottom-9 left-0 font-bold`}>
                    {m.name} · {m.grams} g · {m.kcal} kcal
                  </span>
                </button>
              );
            })}
          </div>

          <ul className="mt-4 space-y-2">
            {macroKcal.map((m) => (
              <li key={m.name} className="flex items-center gap-2 text-sm">
                <span className={`h-3 w-3 rounded-sm ${m.fill}`} />
                <span className="font-bold text-heading">{m.name}</span>
                <span className="ml-auto tabular-nums text-body">
                  {m.grams} g
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Average by meal */}
        <section aria-labelledby="meal-title" className="card p-4">
          <h2
            id="meal-title"
            className="font-display text-xl font-extrabold text-heading"
          >
            Average by meal
          </h2>
          <p className="text-xs text-muted">kcal per logged day</p>

          <ul className="mt-5 space-y-3">
            {mealAverages.map((m) => (
              <li
                key={m.name}
                className="grid grid-cols-[6rem_1fr] items-center gap-2 text-sm"
              >
                <span className="font-bold text-heading">{m.name}</span>
                <span className="flex items-center gap-2">
                  <span
                    className="h-4 rounded-r bg-chart-protein"
                    style={{ width: `calc(${pct(m.kcal, mealMax)} - 3rem)`, minWidth: "4px" }}
                  />
                  <span className="tabular-nums text-body">{m.kcal}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <NutrientPanel
        title="Nutrients, daily average"
        note="Average per logged day in this period, against daily targets"
        totals={avgNutrients}
      />

      {/* Past days: calories and nutrients for each day, newest first */}
      <section aria-labelledby="days-title" className="card mt-5">
        <div className="border-b border-line p-4">
          <h2
            id="days-title"
            className="font-display text-xl font-extrabold text-heading"
          >
            Past days
          </h2>
          <p className="text-xs text-muted">
            Calories and nutrients eaten each day
          </p>
        </div>

        <ul className="divide-y divide-line">
          {pastDays.map((d) => {
            const diff = d.kcal - goal;
            const parts = macroParts(d.carbs, d.fat, d.protein);
            return (
              <li
                key={d.date}
                className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-[6rem_11rem_1fr] sm:items-center sm:gap-5"
              >
                <div>
                  <p className="font-extrabold text-heading">{d.day}</p>
                  <p className="text-xs font-bold text-muted">{d.date}</p>
                </div>

                <div className="text-right sm:text-left">
                  <p className="font-display text-xl font-extrabold tabular-nums text-heading">
                    {d.kcal.toLocaleString()}
                    <span className="text-xs font-bold text-muted"> kcal</span>
                  </p>
                  <p
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold text-heading ${
                      diff > 0 ? "bg-red-soft" : "bg-green-soft"
                    }`}
                  >
                    {diff === 0
                      ? "On goal"
                      : `${Math.abs(diff).toLocaleString()} ${diff > 0 ? "over" : "under"} goal`}
                  </p>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <div aria-hidden="true" className="flex h-2 gap-0.5">
                    {parts.map((m) => (
                      <span
                        key={m.name}
                        style={{ flexGrow: m.kcal }}
                        className={`basis-0 rounded-sm ${m.fill}`}
                      />
                    ))}
                  </div>
                  <dl className="mt-2 grid grid-cols-3 gap-2">
                    {parts.map((m) => (
                      <div key={m.name}>
                        <dt className="flex items-center gap-1.5 text-xs font-bold text-muted">
                          <span className={`h-2.5 w-2.5 rounded-sm ${m.fill}`} />
                          {m.name}
                        </dt>
                        <dd className="text-sm font-bold tabular-nums text-heading">
                          {m.grams} g
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
