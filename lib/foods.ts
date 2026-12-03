import type { Nutrients } from "./nutrients";

export const categories = [
  { id: "fruit", label: "Fruit", emoji: "🍌" },
  { id: "rice-grains", label: "Rice & grains", emoji: "🍚" },
  { id: "meat-fish", label: "Meat & fish", emoji: "🍗" },
  { id: "dairy", label: "Dairy", emoji: "🥛" },
  { id: "vegetables", label: "Vegetables", emoji: "🥬" },
  { id: "drinks", label: "Drinks", emoji: "☕" },
  { id: "snacks", label: "Snacks", emoji: "🍪" },
  { id: "other", label: "Other", emoji: "🍽️" },
] as const;

export type CategoryId = (typeof categories)[number]["id"];

export type Food = {
  id: number;
  name: string;
  category: CategoryId;
  portion: string; // e.g. "1 medium (60 g)"
  kcal: number; // per portion
  nutrients: Nutrients; // per portion
  notes: string;
  /** Built-in foods are shared by every user and cannot be removed. */
  builtIn: boolean;
};

/** A food before it is saved: the database sets the id and the owner. */
export type NewFood = Omit<Food, "id" | "builtIn">;

/** Row of the `foods` table. The built-in list is seeded by
 *  supabase/migrations/0002_builtin_foods.sql and 0003_more_builtin_foods.sql. */
export type FoodRow = NewFood & { id: number; user_id: string | null };

export const foodFromRow = (row: FoodRow): Food => ({
  id: row.id,
  name: row.name,
  category: row.category,
  portion: row.portion,
  kcal: row.kcal,
  nutrients: row.nutrients,
  notes: row.notes,
  builtIn: row.user_id === null,
});

/**
 * Weight of one portion in grams, read from the portion text: "1 medium
 * (100 g)" gives 100. Millilitres count as grams. Returns null when the text
 * holds no weight, so the food cannot be compared by weight.
 */
export function portionGrams(portion: string): number | null {
  const match = /(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/i.exec(portion);
  if (!match) return null;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const grams = unit === "kg" || unit === "l" ? amount * 1000 : amount;
  return grams > 0 ? grams : null;
}

