"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { FoodPicker, type FoodPickerHandle } from "@/components/food-picker";
import type { Food } from "@/lib/foods";
import { onePortion, unitsFor, type Unit } from "@/lib/log";

const unitLabels: Record<Unit, string> = {
  portion: "portions",
  g: "grams",
  mg: "milligrams",
};

const field =
  "rounded-xl border border-line-strong bg-canvas py-2.5 text-base text-heading focus:border-green focus:outline-none";

/**
 * Form for logging one saved food: which food and how much of it. The amount
 * counts portions unless grams or milligrams is chosen.
 */
export function AddFoodForm({
  foods,
  loading,
  onAdd,
}: Readonly<{
  foods: Food[];
  loading: boolean;
  /** Saves the entry. Resolves to true when saved, so the form can clear. */
  onAdd: (food: Food, amount: number, unit: Unit) => Promise<boolean>;
}>) {
  const [food, setFood] = useState<Food | null>(null);
  const picker = useRef<FoodPickerHandle>(null);
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState<Unit>("portion");
  const units = unitsFor(food);

  // An amount still at its starting value follows the food and unit as one
  // portion: 1, or the portion's weight. A typed amount is kept as typed.
  const untouched = qty === String(onePortion(food, unit));

  function chooseFood(next: Food) {
    const nextUnit = unitsFor(next).includes(unit) ? unit : "portion";
    if (untouched || nextUnit !== unit) {
      setQty(String(onePortion(next, nextUnit)));
    }
    setUnit(nextUnit);
    setFood(next);
  }

  function changeUnit(next: Unit) {
    if (untouched) setQty(String(onePortion(food, next)));
    setUnit(next);
  }

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // Add pressed with no food chosen: show the list to choose from.
    if (!food) return picker.current?.open();
    const amount = Number(qty);
    if (!Number.isFinite(amount) || amount <= 0) return;
    if (!(await onAdd(food, amount, unit))) return; // keep the form to retry
    setFood(null);
    setQty("1");
    setUnit("portion");
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-3 border-t border-line p-4 sm:grid-cols-[1fr_14rem_auto] sm:items-end"
    >
      <FoodPicker
        ref={picker}
        foods={foods}
        loading={loading}
        value={food}
        onChange={chooseFood}
      />
      <div className="min-w-0">
        <label htmlFor="amount" className="text-xs font-bold text-muted">
          Amount
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="amount"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            type="number"
            inputMode="decimal"
            min={unit === "portion" ? "0.25" : "0.01"}
            step={unit === "portion" ? "0.25" : "any"}
            required
            className={`${field} min-w-0 flex-1 px-3`}
          />
          <select
            aria-label="Unit"
            value={unit}
            onChange={(e) => changeUnit(e.target.value as Unit)}
            className={`${field} px-2`}
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {unitLabels[u]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="submit"
        className="squish mb-1 flex items-center justify-center gap-1.5 rounded-full bg-green px-5 py-2.5 font-extrabold text-on-fill"
      >
        <Plus className="h-5 w-5" strokeWidth={3} />
        Add
      </button>
      {food && units.length === 1 && (
        <p className="text-xs text-muted sm:col-span-3">
          This meal&apos;s portion has no weight, so it can only be added in
          portions.
        </p>
      )}
    </form>
  );
}
