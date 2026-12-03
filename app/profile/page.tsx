"use client";

import { useEffect, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { useProfile } from "@/components/profile-store";
import { nutrientGroups, nutrients, type NutrientId } from "@/lib/nutrients";
import {
  activityLevels,
  defaultKcalGoal,
  defaultTargets,
  sexes,
  suggestKcal,
  type ActivityId,
  type Profile,
  type SexId,
} from "@/lib/profile";

// The form keeps every number as text while it is being typed.
type Draft = {
  name: string;
  age: string;
  sex: SexId;
  heightCm: string;
  weightKg: string;
  activity: ActivityId;
  kcalGoal: string;
  targets: Record<NutrientId, string>;
};
type TextKey = "name" | "age" | "heightCm" | "weightKg" | "kcalGoal";

const targetText = (targets: Profile["targets"]) =>
  Object.fromEntries(
    nutrients.map((n) => [n.id, String(targets[n.id])]),
  ) as Draft["targets"];

const toDraft = (p: Profile): Draft => ({
  name: p.name,
  age: p.age?.toString() ?? "",
  sex: p.sex,
  heightCm: p.heightCm?.toString() ?? "",
  weightKg: p.weightKg?.toString() ?? "",
  activity: p.activity,
  kcalGoal: String(p.kcalGoal),
  targets: targetText(p.targets),
});

/** Blank is allowed and becomes null. Anything else must be above 0. */
const optionalNumber = (value: string) => {
  if (!value.trim()) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : Number.NaN;
};

const field =
  "mt-1 w-full rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-base text-heading placeholder:text-muted focus:border-green focus:outline-none";
const fieldLabel = "text-xs font-bold text-muted";
const cardTitle = "font-display text-xl font-extrabold text-heading";

export default function ProfilePage() {
  const { profile, saveProfile } = useProfile();
  const [draft, setDraft] = useState(() => toDraft(profile));
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  // The saved profile arrives from the database after the first render.
  useEffect(() => setDraft(toDraft(profile)), [profile]);

  const change = (patch: Partial<Draft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setSaved(false);
  };
  const setText =
    (key: TextKey) => (e: React.ChangeEvent<HTMLInputElement>) =>
      change({ [key]: e.target.value });

  const age = optionalNumber(draft.age);
  const heightCm = optionalNumber(draft.heightCm);
  const weightKg = optionalNumber(draft.weightKg);
  const suggested = suggestKcal({
    age: age || null,
    heightCm: heightCm || null,
    weightKg: weightKg || null,
    sex: draft.sex,
    activity: draft.activity,
  });

  async function save(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const problems: string[] = [];
    if (Number.isNaN(age)) problems.push("Age must be a number above 0.");
    if (Number.isNaN(heightCm)) problems.push("Height must be a number above 0.");
    if (Number.isNaN(weightKg)) problems.push("Weight must be a number above 0.");

    const kcalGoal = Number(draft.kcalGoal);
    if (!Number.isFinite(kcalGoal) || kcalGoal <= 0) {
      problems.push("Calorie target must be a number above 0.");
    }

    const targets = { ...defaultTargets };
    for (const n of nutrients) {
      const amount = Number(draft.targets[n.id]);
      if (!draft.targets[n.id].trim() || !Number.isFinite(amount) || amount <= 0) {
        problems.push(`${n.label} must be a number above 0.`);
      } else {
        targets[n.id] = amount;
      }
    }

    setErrors(problems);
    setSaved(false);
    if (problems.length > 0) return;
    setBusy(true);
    const failed = await saveProfile({
      name: draft.name.trim(),
      age,
      sex: draft.sex,
      heightCm,
      weightKg,
      activity: draft.activity,
      kcalGoal: Math.round(kcalGoal),
      targets,
    });
    setBusy(false);
    if (failed) setErrors([`Could not save: ${failed}`]);
    else setSaved(true);
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-10 pt-2">
      <p className="text-sm font-bold text-muted">
        {profile.name ? `Hi, ${profile.name}` : "Your details and daily targets"}
      </p>
      <h1 className="font-display text-3xl font-extrabold text-heading">
        Profile
      </h1>

      <form onSubmit={save} noValidate className="mt-4 grid gap-5">
        {/* Who you are */}
        <section aria-labelledby="about-title" className="card">
          <h2 id="about-title" className={`border-b border-line p-4 ${cardTitle}`}>
            About you
          </h2>
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
            <label className="col-span-2 block sm:col-span-3">
              <span className={fieldLabel}>Name</span>
              <input
                value={draft.name}
                onChange={setText("name")}
                autoComplete="given-name"
                className={field}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Age (years)</span>
              <input
                value={draft.age}
                onChange={setText("age")}
                type="number"
                inputMode="numeric"
                min="1"
                className={field}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Height (cm)</span>
              <input
                value={draft.heightCm}
                onChange={setText("heightCm")}
                type="number"
                inputMode="decimal"
                min="1"
                className={field}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Weight (kg)</span>
              <input
                value={draft.weightKg}
                onChange={setText("weightKg")}
                type="number"
                inputMode="decimal"
                min="1"
                step="0.1"
                className={field}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Sex</span>
              <select
                value={draft.sex}
                onChange={(e) => change({ sex: e.target.value as SexId })}
                className={field}
              >
                {sexes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2 block">
              <span className={fieldLabel}>Activity</span>
              <select
                value={draft.activity}
                onChange={(e) =>
                  change({ activity: e.target.value as ActivityId })
                }
                className={field}
              >
                {activityLevels.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* Calories */}
        <section aria-labelledby="kcal-title" className="card">
          <div className="border-b border-line p-4">
            <h2 id="kcal-title" className={cardTitle}>
              Calorie target
            </h2>
            <p className="text-xs text-muted">
              Used on the Today and Analysis tabs.
            </p>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-[12rem_1fr] sm:items-end">
            <label className="block">
              <span className={fieldLabel}>Calories per day (kcal)</span>
              <input
                value={draft.kcalGoal}
                onChange={setText("kcalGoal")}
                type="number"
                inputMode="numeric"
                min="1"
                className={field}
              />
            </label>
            {suggested ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-green-soft px-3 py-2.5 text-sm text-heading">
                <p className="min-w-0 flex-1">
                  About <b>{suggested.toLocaleString()} kcal</b> keeps your
                  weight steady. Estimate only, not medical advice.
                </p>
                <button
                  type="button"
                  onClick={() => change({ kcalGoal: String(suggested) })}
                  className="min-h-11 rounded-full border border-green-soft-line bg-surface px-4 text-sm font-extrabold text-heading"
                >
                  Use this
                </button>
              </div>
            ) : (
              <p className="rounded-xl bg-sunk px-3 py-2.5 text-sm text-body">
                Fill in age, height and weight to see a suggested amount.
              </p>
            )}
          </div>
        </section>

        {/* Nutrient targets and limits */}
        <section aria-labelledby="targets-title" className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
            <div>
              <h2 id="targets-title" className={cardTitle}>
                Nutrient targets and limits
              </h2>
              <p className="text-xs text-muted">
                Amount per day. A limit is a maximum to stay under.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                change({
                  kcalGoal: String(defaultKcalGoal),
                  targets: targetText(defaultTargets),
                })
              }
              className="flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-sm font-extrabold text-heading"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2.5} />
              Reset to defaults
            </button>
          </div>

          <div className="space-y-5 p-4">
            {nutrientGroups.map((group) => (
              <fieldset key={group.id}>
                <legend className="text-sm font-extrabold text-heading">
                  {group.label}
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {nutrients
                    .filter((n) => n.group === group.id)
                    .map((n) => (
                      <label key={n.id} className="block">
                        <span className={fieldLabel}>
                          {n.label} ({n.unit})
                          {n.limit && (
                            <span className="ml-1.5 rounded-full bg-red-soft px-1.5 py-0.5 text-heading">
                              Limit
                            </span>
                          )}
                        </span>
                        <input
                          value={draft.targets[n.id]}
                          onChange={(e) =>
                            change({
                              targets: {
                                ...draft.targets,
                                [n.id]: e.target.value,
                              },
                            })
                          }
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          className={field}
                        />
                      </label>
                    ))}
                </div>
              </fieldset>
            ))}
          </div>
        </section>

        <div aria-live="polite" className="grid gap-2 empty:hidden">
          {errors.length > 0 && (
            <ul className="rounded-xl bg-red-soft px-3 py-2 text-sm font-bold text-heading">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
          {saved && (
            <p className="rounded-xl bg-green-soft px-3 py-2 text-sm font-bold text-heading">
              Saved. Today and Analysis now use these targets.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="squish mb-1 flex items-center justify-center gap-1.5 rounded-full bg-green px-5 py-3 font-extrabold text-on-fill disabled:opacity-60 sm:justify-self-start sm:px-8"
        >
          <Check className="h-5 w-5" strokeWidth={3} />
          {busy ? "Saving" : "Save profile"}
        </button>
      </form>
    </main>
  );
}
