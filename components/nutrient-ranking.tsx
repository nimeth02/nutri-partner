"use client";

import { useState } from "react";
import { useProfile } from "@/components/profile-store";
import type { Food } from "@/lib/foods";
import { formatAmount, nutrientGroups, nutrients } from "@/lib/nutrients";
import { rankFoods, scoredNutrients, type RankBy } from "@/lib/ranking";

/** Rows shown until "Show all" is pressed. */
const shortList = 5;

const overall = [
  { id: "vitamin", label: "All vitamins", noun: "vitamins" },
  { id: "mineral", label: "All minerals", noun: "minerals" },
] as const;

// Macros are left out: this ranking is for vitamins and minerals.
const pickGroups = nutrientGroups.filter((g) => g.id !== "macro");

/** "Vitamin C" to "vitamin C", for use inside a sentence. */
const inSentence = (label: string) => label[0].toLowerCase() + label.slice(1);

/**
 * Ranks the given foods by the vitamins and minerals in 100 g, so foods are
 * compared by weight and not by portion size.
 */
export function NutrientRanking({ foods }: Readonly<{ foods: Food[] }>) {
  const { targets } = useProfile().profile;
  const [by, setBy] = useState<RankBy>("vitamin");
  const [showAll, setShowAll] = useState(false);

  const { rows, unweighed } = rankFoods(foods, by, targets);
  const single = nutrients.find((n) => n.id === by);
  const group = overall.find((g) => g.id === by);
  const what = single ? inSentence(single.label) : (group?.noun ?? "");
  const top = rows[0]?.value ?? 0;
  const listed = showAll ? rows : rows.slice(0, shortList);

  let note: string;
  if (single) {
    const target = `${targets[single.id].toLocaleString()} ${single.unit}`;
    note = `Amount in 100 g of each meal. Daily ${single.limit ? "limit" : "target"}: ${target}.`;
  } else {
    const counted = scoredNutrients(by as "vitamin" | "mineral").length;
    const leftOut = by === "mineral" ? " Sodium is a limit, so it is left out." : "";
    note = `How much of your daily targets 100 g covers: the average across ${counted} ${what}, each counted up to 100%.${leftOut}`;
  }

  return (
    <section aria-labelledby="ranking-title" className="card mt-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
        <div className="min-w-0 flex-1 basis-56">
          <h3
            id="ranking-title"
            className="font-display text-xl font-extrabold text-heading"
          >
            Most {what} per 100 g
          </h3>
          <p className="text-xs text-muted">
            {note} Uses the search and category above.
          </p>
        </div>

        <label className="block">
          <span className="sr-only">Rank meals by</span>
          <select
            value={by}
            onChange={(e) => setBy(e.target.value as RankBy)}
            className="min-h-11 rounded-xl border border-line-strong bg-canvas px-3 text-base font-bold text-heading focus:border-green focus:outline-none"
          >
            <optgroup label="Overall">
              {overall.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </optgroup>
            {pickGroups.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {nutrients
                  .filter((n) => n.group === g.id)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      {rows.length === 0 ? (
        <p className="p-4 text-sm text-muted">
          None of these meals has {what} recorded.
        </p>
      ) : (
        <ol className="divide-y divide-line">
          {listed.map(({ food, value, richIn }, index) => (
            <li
              key={food.id}
              className="grid grid-cols-[1.75rem_1fr] gap-x-2 px-4 py-3"
            >
              <span
                aria-hidden="true"
                className="text-sm font-extrabold tabular-nums text-muted"
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-bold text-heading">
                    {food.name}
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums text-heading">
                    {formatAmount(value)}
                    {single ? ` ${single.unit}` : "%"}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1 h-2 overflow-hidden rounded-full bg-sunk"
                >
                  <div
                    className="h-full rounded-full bg-chart-protein"
                    style={{ width: `${(value / top) * 100}%` }}
                  />
                </div>
                <p className="mt-1 truncate text-xs text-muted">
                  {single
                    ? `${formatAmount(food.nutrients[single.id] ?? 0)} ${single.unit} in ${food.portion}`
                    : `Mostly ${richIn.map((n) => inSentence(n.label)).join(" and ")}`}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}

      {(rows.length > shortList || unweighed > 0) && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line p-4">
          {rows.length > shortList && (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}
              className="min-h-11 rounded-full border border-line-strong bg-surface px-4 text-sm font-extrabold text-heading"
            >
              {showAll ? `Show top ${shortList}` : `Show all ${rows.length}`}
            </button>
          )}
          {unweighed > 0 && (
            <p className="text-xs text-muted">
              {unweighed} {unweighed === 1 ? "meal is" : "meals are"} left out:
              the portion has no weight in g or ml.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
