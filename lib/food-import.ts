import { categories, type CategoryId, type NewFood } from "./foods";
import { nutrients, type Nutrients } from "./nutrients";

export type ImportResult = { foods: NewFood[]; errors: string[] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/**
 * Reads foods from JSON text. Accepts one food object, an array of them, or
 * an object with a `foods` or `meals` array. Markdown code fences around the
 * JSON are ignored, so a reply copied from an AI chat can be pasted as is.
 * Valid foods are returned even when other items have errors.
 */
export function parseFoodsJson(input: string): ImportResult {
  const cleaned = input
    .trim()
    .replace(/^```[a-z]*\s*/i, "")
    .replace(/```$/, "")
    .trim();
  if (!cleaned) return { foods: [], errors: ["Paste JSON or choose a file first."] };

  let data: unknown;
  try {
    data = JSON.parse(cleaned);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    return { foods: [], errors: [`Not valid JSON: ${reason}`] };
  }

  if (isRecord(data)) {
    const list = data.foods ?? data.meals;
    data = Array.isArray(list) ? list : [data];
  }
  if (!Array.isArray(data) || data.length === 0) {
    return { foods: [], errors: ["Expected a food object or a list of foods."] };
  }

  const foods: NewFood[] = [];
  const errors: string[] = [];

  data.forEach((item: unknown, index) => {
    const label = `Item ${index + 1}`;
    if (!isRecord(item)) {
      errors.push(`${label}: not an object.`);
      return;
    }
    const name = text(item.name);
    const portion = text(item.portion);
    const kcal = Number(item.kcal ?? item.calories);
    const problems: string[] = [];
    if (!name) problems.push("name is missing");
    if (!portion) problems.push("portion is missing");
    if (!Number.isFinite(kcal) || kcal <= 0) {
      problems.push("kcal must be a number above 0");
    }
    if (problems.length > 0) {
      errors.push(`${name || label}: ${problems.join(", ")}.`);
      return;
    }

    // Nutrients may sit in a `nutrients` object or directly on the food.
    const source = isRecord(item.nutrients)
      ? { ...item, ...item.nutrients }
      : item;
    const recorded: Nutrients = {};
    for (const n of nutrients) {
      const raw = source[n.id];
      if (typeof raw !== "number" && typeof raw !== "string") continue;
      const amount = Number(raw);
      if (raw !== "" && Number.isFinite(amount) && amount > 0) {
        recorded[n.id] = amount;
      }
    }

    const category = categories.find((c) => c.id === item.category)?.id;
    foods.push({
      name,
      category: category ?? ("other" satisfies CategoryId),
      portion,
      kcal: Math.round(kcal),
      nutrients: recorded,
      notes: text(item.notes),
    });
  });

  return { foods, errors };
}

const exampleNutrients = nutrients
  .map((n) => `      "${n.id}": 0`)
  .join(",\n");

/** Prompt to give an AI assistant so its answer can be imported directly. */
export const importPrompt = `Give nutrition facts for these foods: <LIST YOUR FOODS HERE>

Reply with only a JSON array in this exact format, one object per food:

[
  {
    "name": "Food name",
    "category": "fruit",
    "portion": "1 medium (100 g)",
    "kcal": 0,
    "nutrients": {
${exampleNutrients}
    },
    "notes": "Short detail, or empty"
  }
]

Rules:
- All amounts are for one portion as written in "portion".
- "category" must be one of: ${categories.map((c) => c.id).join(", ")}.
- Units: ${nutrients.map((n) => `${n.id} in ${n.unit}`).join(", ")}.
- Use numbers only, no units in values. Leave out a nutrient if unknown.`;
