import { portionGrams, type Food } from "./foods";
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

/** What an amount eaten counts: the food's own portions, or a weight. */
export type Unit = "portion" | "g" | "mg";

const perGram = { g: 1, mg: 1000 };

/** Units `food` can be logged in. A weight needs the portion text to say what
 *  one portion weighs; without that only portions can be counted. */
export function unitsFor(food: Food | null): Unit[] {
  return food && portionGrams(food.portion) ? ["portion", "g", "mg"] : ["portion"];
}

/** One portion of `food` written in `unit`: 1, or the portion's weight. */
export function onePortion(food: Food | null, unit: Unit): number {
  if (unit === "portion" || !food) return 1;
  const weight = (portionGrams(food.portion) ?? 0) * perGram[unit];
  return Math.round(weight * 1000) / 1000;
}

/** Values to insert when `amount` of `food` is eaten, counted in `unit`. */
export function newEntry(
  food: Food,
  amount: number,
  unit: Unit,
  meal: SlotId,
  day: string,
) {
  const portions = amount / onePortion(food, unit);
  return {
    eaten_on: day,
    meal,
    name: food.name,
    // A weighed amount is logged as one portion of that weight: "1 × 150 g".
    portion: unit === "portion" ? food.portion : `${amount} ${unit}`,
    qty: unit === "portion" ? amount : 1,
    kcal: Math.round(food.kcal * portions),
    nutrients: addNutrients({}, food.nutrients, portions),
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
