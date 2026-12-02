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
 *  supabase/migrations/0002_builtin_foods.sql. */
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

