import type { Food } from "./foods";
import { addNutrients, type Nutrients } from "./nutrients";

export const slots = [
  { id: "breakfast", label: "Breakfast", emoji: "🍳", time: "7:30 am" },
  { id: "morning-tea", label: "Morning tea", emoji: "☕", time: "10:30 am" },
  { id: "lunch", label: "Lunch", emoji: "🍛", time: "1:00 pm" },
  { id: "evening-tea", label: "Evening tea", emoji: "🫖", time: "4:00 pm" },
  { id: "dinner", label: "Dinner", emoji: "🥗", time: "8:00 pm" },
  // Anything outside the fixed meals: snacks, drinks, late bites.
  { id: "others", label: "Others", emoji: "🍪", time: "" },
] as const;

export type SlotId = (typeof slots)[number]["id"];

/** One logged food: a row of the `log_entries` table. Holds its own totals,
 *  so deleting the saved food later does not change what was logged. */
export type Entry = {
  id: number;
  eaten_on: string; // YYYY-MM-DD
  meal: SlotId;
  name: string;
  portion: string;
  qty: number;
  kcal: number; // already multiplied by qty
  nutrients: Nutrients; // already multiplied by qty
};

export const entryColumns = "id, eaten_on, meal, name, portion, qty, kcal, nutrients";

/** Values to insert when `qty` portions of `food` are eaten. */
export function newEntry(food: Food, qty: number, meal: SlotId, day: string) {
  return {
    eaten_on: day,
    meal,
    name: food.name,
    portion: food.portion,
    qty,
    kcal: Math.round(food.kcal * qty),
    nutrients: addNutrients({}, food.nutrients, qty),
  };
}

/** Calendar date in the device's time zone as YYYY-MM-DD. */
export function isoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The date `days` days before `date`. */
export function daysBefore(date: Date, days: number): Date {
  const out = new Date(date);
  out.setDate(out.getDate() - days);
  return out;
}
