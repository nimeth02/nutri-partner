"use client";

import { useState } from "react";
import { Copy, Plus, Search, Trash2, Upload } from "lucide-react";
import { useFoods } from "@/components/food-store";
import { NutrientRanking } from "@/components/nutrient-ranking";
import { importPrompt, parseFoodsJson } from "@/lib/food-import";
import { categories, type CategoryId, type Food } from "@/lib/foods";
import {
  formatAmount,
  nutrientGroups,
  nutrients,
  type Nutrient,
  type NutrientId,
  type Nutrients,
} from "@/lib/nutrients";

const mainMacros: NutrientId[] = ["carbs", "protein", "fat"];
const otherNutrients = nutrients.filter((n) => !mainMacros.includes(n.id));

const emptyForm = {
  name: "",
  category: "fruit" as CategoryId,
  portion: "",
  kcal: "",
  notes: "",
};
type TextKey = keyof typeof emptyForm;
type NutrientInputs = Partial<Record<NutrientId, string>>;

// On a phone the two forms stay closed behind these buttons, so the saved
// meals come first. On a wide screen both forms are always shown.
const panels = [
  { id: "add", label: "Add a meal", icon: Plus },
  { id: "import", label: "Import", icon: Upload },
] as const;
type PanelId = (typeof panels)[number]["id"];

const field =
  "mt-1 w-full rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-base text-heading placeholder:text-muted focus:border-green focus:outline-none";
const fieldLabel = "text-xs font-bold text-muted";

// Macro order is fixed to match the chart colors: carbs, fat, protein.
const macros = (m: Food) => [
  { name: "Carbs", grams: m.nutrients.carbs ?? 0, fill: "bg-chart-carbs" },
  { name: "Fat", grams: m.nutrients.fat ?? 0, fill: "bg-chart-fat" },
  { name: "Protein", grams: m.nutrients.protein ?? 0, fill: "bg-chart-protein" },
];

export default function MealsPage() {
  const { foods: meals, loading, error: loadError, addFoods, removeFood } = useFoods();
  const [saveError, setSaveError] = useState("");
  const [json, setJson] = useState("");
  const [imported, setImported] = useState<string[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  async function importJson(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = parseFoodsJson(json);
    const failed = await addFoods(result.foods);
    const errors = failed
      ? [...result.errors, `Could not save: ${failed}`]
      : result.errors;
    setImported(failed ? [] : result.foods.map((f) => f.name));
    setImportErrors(errors);
    // Keep the text when something failed so it can be fixed and retried.
    if (errors.length === 0) setJson("");
  }

  async function loadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be chosen again
    if (!file) return;
    setJson(await file.text());
    setImported([]);
    setImportErrors([]);
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(importPrompt);
      setCopied(true);
    } catch {
      setCopied(false); // blocked: the prompt is still shown to copy by hand
    }
  }
  const [form, setForm] = useState(emptyForm);
  const [amounts, setAmounts] = useState<NutrientInputs>({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CategoryId | "all">("all");
  const [panel, setPanel] = useState<PanelId | null>(null);

  const set =
    (key: TextKey) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const nutrientInput = (n: Nutrient) => (
    <input
      value={amounts[n.id] ?? ""}
      onChange={(e) =>
        setAmounts((prev) => ({ ...prev, [n.id]: e.target.value }))
      }
      type="number"
      inputMode="decimal"
      min="0"
      step="any"
      className={field}
    />
  );

  async function addMeal(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const kcal = Number(form.kcal);
    if (!form.name.trim() || !form.portion.trim()) return;
    if (!Number.isFinite(kcal) || kcal <= 0) return;
    // Nutrients are optional: blank or invalid is left out (counts as 0).
    const recorded: Nutrients = {};
    for (const n of nutrients) {
      const amount = Number(amounts[n.id]);
      if (Number.isFinite(amount) && amount > 0) recorded[n.id] = amount;
    }
    const failed = await addFoods([
      {
        name: form.name.trim(),
        category: form.category,
        portion: form.portion.trim(),
        kcal: Math.round(kcal),
        nutrients: recorded,
        notes: form.notes.trim(),
      },
    ]);
    setSaveError(failed ?? "");
    if (failed) return; // keep the form filled so it can be retried
    setForm({ ...emptyForm, category: form.category });
    setAmounts({});
  }

  const search = query.trim().toLowerCase();
  const shown = meals.filter(
    (m) =>
      (filter === "all" || m.category === filter) &&
      m.name.toLowerCase().includes(search),
  );
  const usedCategories = categories.filter((c) =>
    meals.some((m) => m.category === c.id),
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-10 pt-2">
      <p className="text-sm font-bold text-muted">
        {meals.length} saved {meals.length === 1 ? "meal" : "meals"}
      </p>
      <h1 className="font-display text-3xl font-extrabold text-heading">
        Meals
      </h1>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:hidden">
        {panels.map(({ id, label, icon: Icon }) => {
          const open = panel === id;
          return (
            <button
              key={id}
              type="button"
              aria-expanded={open}
              aria-controls={`${id}-panel`}
              onClick={() => setPanel(open ? null : id)}
              className={`flex min-h-12 items-center justify-center gap-1.5 rounded-full border px-4 text-sm font-extrabold ${
                open
                  ? "border-yellow-deep bg-yellow text-yellow-ink"
                  : "border-line-strong bg-surface text-heading"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={2.5} />
              {label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[22rem_1fr] lg:items-start">
        <div className={`${panel ? "grid" : "hidden"} gap-5 lg:grid`}>
        {/* Add a meal */}
        <section
          id="add-panel"
          aria-labelledby="add-title"
          className={`card ${panel === "add" ? "" : "hidden"} lg:block`}
        >
          <h2
            id="add-title"
            className="border-b border-line p-4 font-display text-xl font-extrabold text-heading"
          >
            Add a meal
          </h2>

          <form onSubmit={addMeal} className="grid grid-cols-2 gap-3 p-4">
            <label className="col-span-2 block">
              <span className={fieldLabel}>Name</span>
              <input
                value={form.name}
                onChange={set("name")}
                placeholder="e.g. Ambun banana"
                required
                className={field}
              />
            </label>

            <label className="col-span-2 block">
              <span className={fieldLabel}>Category</span>
              <select
                value={form.category}
                onChange={set("category")}
                className={field}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={fieldLabel}>Portion</span>
              <input
                value={form.portion}
                onChange={set("portion")}
                placeholder="e.g. 1 cup (80 g)"
                required
                className={field}
              />
            </label>

            <label className="block">
              <span className={fieldLabel}>Calories per portion</span>
              <input
                value={form.kcal}
                onChange={set("kcal")}
                type="number"
                inputMode="numeric"
                min="1"
                placeholder="kcal"
                required
                className={field}
              />
            </label>

            <fieldset className="col-span-2">
              <legend className={fieldLabel}>
                Nutrients per portion (optional)
              </legend>
              <div className="mt-1 grid grid-cols-3 gap-3">
                {nutrients
                  .filter((n) => mainMacros.includes(n.id))
                  .map((n) => (
                    <label key={n.id} className="block">
                      <span className={fieldLabel}>
                        {n.label} ({n.unit})
                      </span>
                      {nutrientInput(n)}
                    </label>
                  ))}
              </div>

              <details className="mt-3 rounded-xl border border-line-strong">
                <summary className="cursor-pointer px-3 py-3 text-sm font-extrabold text-heading">
                  Fiber, sugar, vitamins and minerals
                </summary>
                <div className="space-y-4 border-t border-line-strong p-3">
                  {nutrientGroups.map((group) => {
                    const list = otherNutrients.filter(
                      (n) => n.group === group.id,
                    );
                    return (
                      <div key={group.id}>
                        <p className="text-sm font-extrabold text-heading">
                          {group.label}
                        </p>
                        <div className="mt-1 grid grid-cols-2 gap-3">
                          {list.map((n) => (
                            <label key={n.id} className="block">
                              <span className={fieldLabel}>
                                {n.label} ({n.unit})
                              </span>
                              {nutrientInput(n)}
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </details>
            </fieldset>

            <label className="col-span-2 block">
              <span className={fieldLabel}>Details (optional)</span>
              <textarea
                value={form.notes}
                onChange={set("notes")}
                rows={2}
                placeholder="e.g. Cooked with coconut milk"
                className={`${field} resize-none`}
              />
            </label>

            {saveError && (
              <p
                role="alert"
                className="col-span-2 rounded-xl bg-red-soft px-3 py-2 text-sm font-bold text-heading"
              >
                Could not save: {saveError}
              </p>
            )}

            <button
              type="submit"
              className="squish col-span-2 mb-1 flex items-center justify-center gap-1.5 rounded-full bg-green px-5 py-2.5 font-extrabold text-on-fill"
            >
              <Plus className="h-5 w-5" strokeWidth={3} />
              Add meal
            </button>
          </form>
        </section>

        {/* Import meals from JSON */}
        <section
          id="import-panel"
          aria-labelledby="import-title"
          className={`card ${panel === "import" ? "" : "hidden"} lg:block`}
        >
          <div className="border-b border-line p-4">
            <h2
              id="import-title"
              className="font-display text-xl font-extrabold text-heading"
            >
              Import from JSON
            </h2>
            <p className="text-xs text-muted">
              Paste JSON or choose a file. One meal or a list of meals.
            </p>
          </div>

          <form onSubmit={importJson} className="grid gap-3 p-4">
            <label className="block">
              <span className={fieldLabel}>JSON</span>
              <textarea
                value={json}
                onChange={(e) => setJson(e.target.value)}
                rows={6}
                spellCheck={false}
                placeholder={'[{ "name": "Papaya", "portion": "1 cup (140 g)", "kcal": 60 }]'}
                className={`${field} font-mono text-sm`}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-sm font-extrabold text-heading focus-within:border-green">
                <Upload className="h-4 w-4" strokeWidth={2.5} />
                Choose file
                <input
                  type="file"
                  accept=".json,application/json,text/plain"
                  onChange={loadFile}
                  className="sr-only"
                />
              </label>
              <button
                type="submit"
                className="squish mb-1 flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-green px-4 text-sm font-extrabold text-on-fill"
              >
                <Plus className="h-5 w-5" strokeWidth={3} />
                Import
              </button>
            </div>

            <div aria-live="polite" className="grid gap-2 empty:hidden">
              {imported.length > 0 && (
                <p className="rounded-xl bg-green-soft px-3 py-2 text-sm font-bold text-heading">
                  Added {imported.length}: {imported.join(", ")}
                </p>
              )}
              {importErrors.length > 0 && (
                <ul className="rounded-xl bg-red-soft px-3 py-2 text-sm font-bold text-heading">
                  {importErrors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
            </div>

            <details className="rounded-xl border border-line-strong">
              <summary className="cursor-pointer px-3 py-3 text-sm font-extrabold text-heading">
                JSON type and AI prompt
              </summary>
              <div className="border-t border-line-strong p-3">
                <p className="text-sm text-body">
                  Copy this prompt, put your food names in the first line and
                  send it to any AI assistant. Then paste its reply above. It
                  holds the full JSON type with every allowed category and
                  nutrient.
                </p>
                <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-sunk p-3 text-xs text-heading">
                  {importPrompt}
                </pre>
                <button
                  type="button"
                  onClick={copyPrompt}
                  className="mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-sm font-extrabold text-heading"
                >
                  <Copy className="h-4 w-4" strokeWidth={2.5} />
                  {copied ? "Copied" : "Copy prompt"}
                </button>
              </div>
            </details>
          </form>
        </section>
        </div>

        {/* Saved meals */}
        <section aria-labelledby="list-title" className="min-w-0">
          <h2 id="list-title" className="sr-only">
            Saved meals
          </h2>

          <label className="relative block">
            <span className="sr-only">Search meals</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder="Search meals"
              className="w-full rounded-full border border-line-strong bg-surface py-2.5 pl-11 pr-4 text-base text-heading placeholder:text-muted focus:border-green focus:outline-none"
            />
          </label>

          <div
            role="group"
            aria-label="Filter by category"
            className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0"
          >
            {[{ id: "all" as const, label: "All", emoji: "" }, ...usedCategories].map(
              (c) => {
                const selected = filter === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFilter(c.id)}
                    className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-extrabold ${
                      selected
                        ? "border-yellow-deep bg-yellow text-yellow-ink"
                        : "border-line bg-surface text-heading"
                    }`}
                  >
                    {c.emoji && (
                      <span aria-hidden="true" className="mr-1">
                        {c.emoji}
                      </span>
                    )}
                    {c.label}
                  </button>
                );
              },
            )}
          </div>

          {/* Which of the shown meals hold the most vitamins and minerals */}
          {shown.length > 0 && <NutrientRanking foods={shown} />}

          {shown.length === 0 ? (
            <p className="card mt-4 p-4 text-muted">
              {loadError
                ? `Could not load meals: ${loadError}`
                : loading
                  ? "Loading..."
                  : meals.length === 0
                    ? "No meals saved yet. Add your first one."
                    : "No meals match."}
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {shown.map((m) => {
                const category = categories.find((c) => c.id === m.category)!;
                return (
                  <li key={m.id} className="card flex flex-col p-4">
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-soft text-2xl"
                      >
                        {category.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-extrabold text-heading">
                          {m.name}
                        </h3>
                        <p className="text-xs font-bold text-muted">
                          {category.label} · {m.portion}
                          {m.builtIn ? " · Built-in" : ""}
                        </p>
                      </div>
                      {/* Built-in foods are shared and cannot be removed. */}
                      {!m.builtIn && (
                        <button
                          onClick={async () =>
                            setSaveError((await removeFood(m.id)) ?? "")
                          }
                          aria-label={`Remove ${m.name}`}
                          className="-mr-2.5 -mt-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-red-soft hover:text-red"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      )}
                    </div>

                    <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-heading">
                      {m.kcal}
                      <span className="text-xs font-bold text-muted">
                        {" "}
                        kcal per portion
                      </span>
                    </p>

                    <dl className="mt-2 grid grid-cols-3 gap-2">
                      {macros(m).map((macro) => (
                        <div key={macro.name}>
                          <dt className="flex items-center gap-1.5 text-xs font-bold text-muted">
                            <span
                              className={`h-2.5 w-2.5 rounded-sm ${macro.fill}`}
                            />
                            {macro.name}
                          </dt>
                          <dd className="text-sm font-bold tabular-nums text-heading">
                            {macro.grams} g
                          </dd>
                        </div>
                      ))}
                    </dl>

                    {otherNutrients.some((n) => m.nutrients[n.id]) && (
                      <details className="-mb-3 mt-3 border-t border-line">
                        <summary className="cursor-pointer py-3 text-sm font-extrabold text-heading">
                          All nutrients
                        </summary>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 pb-3 text-sm">
                          {otherNutrients
                            .filter((n) => m.nutrients[n.id])
                            .map((n) => (
                              <div
                                key={n.id}
                                className="flex items-baseline justify-between gap-2"
                              >
                                <dt className="text-muted">{n.label}</dt>
                                <dd className="font-bold tabular-nums text-heading">
                                  {formatAmount(m.nutrients[n.id] ?? 0)} {n.unit}
                                </dd>
                              </div>
                            ))}
                        </dl>
                      </details>
                    )}

                    {m.notes && (
                      <p className="mt-3 border-t border-line pt-3 text-sm text-body">
                        {m.notes}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
