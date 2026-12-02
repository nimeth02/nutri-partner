import { nutrients, type NutrientId } from "./nutrients";

export const sexes = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
  { id: "unspecified", label: "Prefer not to say" },
] as const;
export type SexId = (typeof sexes)[number]["id"];

export const activityLevels = [
  { id: "sedentary", label: "Little or no exercise", factor: 1.2 },
  { id: "light", label: "Light: 1 to 3 days a week", factor: 1.375 },
  { id: "moderate", label: "Moderate: 3 to 5 days a week", factor: 1.55 },
  { id: "active", label: "Hard: 6 to 7 days a week", factor: 1.725 },
] as const;
export type ActivityId = (typeof activityLevels)[number]["id"];

/** Daily target for every nutrient, or the daily ceiling for limit nutrients. */
export type Targets = Record<NutrientId, number>;

export type Profile = {
  name: string;
  age: number | null;
  sex: SexId;
  heightCm: number | null;
  weightKg: number | null;
  activity: ActivityId;
  kcalGoal: number;
  targets: Targets;
};

export const defaultKcalGoal = 2100;
export const defaultTargets = Object.fromEntries(
  nutrients.map((n) => [n.id, n.target]),
) as Targets;

export const defaultProfile: Profile = {
  name: "",
  age: null,
  sex: "unspecified",
  heightCm: null,
  weightKg: null,
  activity: "light",
  kcalGoal: defaultKcalGoal,
  targets: defaultTargets,
};

/**
 * Estimated calories to keep the current weight: Mifflin-St Jeor resting
 * energy times an activity factor. A general estimate, not medical advice.
 * Returns null until age, height and weight are all given.
 */
export function suggestKcal(
  body: Pick<Profile, "age" | "sex" | "heightCm" | "weightKg" | "activity">,
): number | null {
  const { age, sex, heightCm, weightKg, activity } = body;
  if (!age || !heightCm || !weightKg) return null;
  // The formula has a male (+5) and a female (-161) constant. With sex not
  // given, the midpoint is used.
  const constant = sex === "male" ? 5 : sex === "female" ? -161 : -78;
  const resting = 10 * weightKg + 6.25 * heightCm - 5 * age + constant;
  const factor = activityLevels.find((a) => a.id === activity)!.factor;
  return Math.round((resting * factor) / 10) * 10;
}
