// Single list of every nutrient the app tracks. Add a nutrient here and it
// shows up in the meal form, the Today totals and the Analysis page.

export const nutrientGroups = [
  { id: "macro", label: "Macros" },
  { id: "vitamin", label: "Vitamins" },
  { id: "mineral", label: "Minerals" },
] as const;

export type GroupId = (typeof nutrientGroups)[number]["id"];

type NutrientDef = {
  id: string;
  label: string;
  unit: "g" | "mg" | "µg";
  /** Daily amount to aim for, or the daily ceiling when `limit` is true. */
  target: number;
  group: GroupId;
  /** True when the target is a maximum (stay under), not a goal to reach. */
  limit?: boolean;
};

// Carbs, protein and fat targets are the app's dummy goals. The rest are the
// US FDA Daily Values for adults: general reference numbers, not personal
// advice. Replace with per-user targets later.
const defs = [
  { id: "carbs", label: "Carbs", unit: "g", target: 260, group: "macro" },
  { id: "protein", label: "Protein", unit: "g", target: 105, group: "macro" },
  { id: "fat", label: "Fat", unit: "g", target: 70, group: "macro" },
  { id: "fiber", label: "Fiber", unit: "g", target: 28, group: "macro" },
  { id: "sugar", label: "Sugar", unit: "g", target: 50, group: "macro", limit: true },

  { id: "vitA", label: "Vitamin A", unit: "µg", target: 900, group: "vitamin" },
  { id: "vitB6", label: "Vitamin B6", unit: "mg", target: 1.7, group: "vitamin" },
  { id: "vitB12", label: "Vitamin B12", unit: "µg", target: 2.4, group: "vitamin" },
  { id: "vitC", label: "Vitamin C", unit: "mg", target: 90, group: "vitamin" },
  { id: "vitD", label: "Vitamin D", unit: "µg", target: 20, group: "vitamin" },
  { id: "vitE", label: "Vitamin E", unit: "mg", target: 15, group: "vitamin" },
  { id: "folate", label: "Folate", unit: "µg", target: 400, group: "vitamin" },

  { id: "calcium", label: "Calcium", unit: "mg", target: 1300, group: "mineral" },
  { id: "iron", label: "Iron", unit: "mg", target: 18, group: "mineral" },
  { id: "magnesium", label: "Magnesium", unit: "mg", target: 420, group: "mineral" },
  { id: "potassium", label: "Potassium", unit: "mg", target: 4700, group: "mineral" },
  { id: "zinc", label: "Zinc", unit: "mg", target: 11, group: "mineral" },
  { id: "sodium", label: "Sodium", unit: "mg", target: 2300, group: "mineral", limit: true },
] as const satisfies readonly NutrientDef[];

export type NutrientId = (typeof defs)[number]["id"];
export type Nutrient = NutrientDef & { id: NutrientId };
export const nutrients: readonly Nutrient[] = defs;

/** Amount of each nutrient. A missing key means 0 / not recorded. */
export type Nutrients = Partial<Record<NutrientId, number>>;

/** Returns `total` plus `part` multiplied by `qty`. */
export function addNutrients(
  total: Nutrients,
  part: Nutrients,
  qty = 1,
): Nutrients {
  const out: Nutrients = { ...total };
  for (const n of nutrients) {
    const amount = part[n.id];
    if (amount) out[n.id] = (out[n.id] ?? 0) + amount * qty;
  }
  return out;
}

/** Whole numbers from 10 up, one decimal below. */
export function formatAmount(value: number): string {
  return value >= 10
    ? Math.round(value).toLocaleString()
    : String(Math.round(value * 10) / 10);
}
