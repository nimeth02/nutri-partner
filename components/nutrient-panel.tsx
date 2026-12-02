"use client";

import { TriangleAlert } from "lucide-react";
import { useProfile } from "@/components/profile-store";
import {
  formatAmount,
  nutrientGroups,
  nutrients,
  type Nutrients,
} from "@/lib/nutrients";

/** Every tracked nutrient against its daily target, grouped. */
export function NutrientPanel({
  title,
  note,
  totals,
}: Readonly<{ title: string; note: string; totals: Nutrients }>) {
  const { targets } = useProfile().profile;

  return (
    <section aria-labelledby="nutrients-title" className="card mt-5">
      <div className="border-b border-line p-4">
        <h2
          id="nutrients-title"
          className="font-display text-xl font-extrabold text-heading"
        >
          {title}
        </h2>
        <p className="text-xs text-muted">{note}</p>
      </div>

      <div className="grid gap-x-8 gap-y-6 p-4 md:grid-cols-2 lg:grid-cols-3">
        {nutrientGroups.map((group) => (
          <div key={group.id}>
            <h3 className="text-sm font-extrabold text-heading">
              {group.label}
            </h3>
            <ul className="mt-3 space-y-3">
              {nutrients
                .filter((n) => n.group === group.id)
                .map((n) => {
                  const amount = totals[n.id] ?? 0;
                  const target = targets[n.id];
                  const percent = Math.round((amount / target) * 100);
                  const over = Boolean(n.limit) && percent > 100;
                  return (
                    <li key={n.id}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-bold text-heading">
                          {n.label}
                        </span>
                        <span className="tabular-nums text-body">
                          {formatAmount(amount)} / {target.toLocaleString()}{" "}
                          {n.unit}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="mt-1 h-2 overflow-hidden rounded-full bg-sunk"
                      >
                        <div
                          className="h-full rounded-full bg-chart-protein"
                          style={{ width: `${Math.min(percent, 100)}%` }}
                        />
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        {percent}% of daily {n.limit ? "limit" : "target"}
                        {over && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-soft px-2 py-0.5 font-bold text-heading">
                            <TriangleAlert className="h-3 w-3" />
                            Over limit
                          </span>
                        )}
                      </p>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
