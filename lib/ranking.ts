import { portionGrams, type Food } from "./foods";
import { nutrients, type Nutrient, type NutrientId } from "./nutrients";
import type { Targets } from "./profile";

/** What a ranking compares: one nutrient, or all vitamins or all minerals. */
export type RankBy = NutrientId | "vitamin" | "mineral";

export type RankedFood = {
  food: Food;
  /** One nutrient: its amount in 100 g. A group: the score, 0 to 100. */
  value: number;
  /** A group only: the nutrients 100 g covers most of, largest first. */
  richIn: Nutrient[];
};

export type Ranking = {
  /** Foods with something to compare, highest first. */
  rows: RankedFood[];
  /** Foods left out because their portion text holds no weight. */
  unweighed: number;
};

/** Nutrients a group score covers. Limits such as sodium are not goals. */
export const scoredNutrients = (group: "vitamin" | "mineral") =>
  nutrients.filter((n) => n.group === group && !n.limit);

/**
 * Ranks foods by what 100 g holds, so a small portion and a large one compare
 * fairly. For one nutrient the value is its amount in 100 g. For a group it is
 * the average share of the daily target that 100 g covers across the group's
 * nutrients, each counted up to 100% so one very high nutrient cannot carry
 * the score alone.
 */
export function rankFoods(foods: Food[], by: RankBy, targets: Targets): Ranking {
  const single = nutrients.find((n) => n.id === by);
  const group = by === "vitamin" || by === "mineral" ? scoredNutrients(by) : [];
  const rows: RankedFood[] = [];
  let unweighed = 0;

  for (const food of foods) {
    const grams = portionGrams(food.portion);
    if (!grams) {
      unweighed += 1;
      continue;
    }
    const per100 = (id: NutrientId) => ((food.nutrients[id] ?? 0) / grams) * 100;

    if (single) {
      const value = per100(single.id);
      if (value > 0) rows.push({ food, value, richIn: [] });
      continue;
    }

    const shares = group
      .map((n) => ({ n, share: (per100(n.id) / targets[n.id]) * 100 }))
      .filter((s) => s.share > 0)
      .sort((a, b) => b.share - a.share);
    if (shares.length === 0) continue;
    const total = shares.reduce((t, s) => t + Math.min(s.share, 100), 0);
    rows.push({
      food,
      value: total / group.length,
      richIn: shares.slice(0, 2).map((s) => s.n),
    });
  }

  rows.sort((a, b) => b.value - a.value || a.food.name.localeCompare(b.food.name));
  return { rows, unweighed };
}
