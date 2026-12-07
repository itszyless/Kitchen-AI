export const meals = ["Breakfast", "Lunch", "Dinner", "Snacks"] as const;
export type Meal = (typeof meals)[number];
export type DiaryEntry = {
  id: string;
  /** Local day key, YYYY-MM-DD. */
  day: string;
  meal: Meal;
  name: string;
  kcal: number;
  protein: number;
  carbs?: number;
  fat?: number;
  recipeId?: string;
  /** When it was tracked, ISO time. Used for the morning and evening chests. */
  at?: string;
};
export type NutritionGoals = {
  kcal: number;
  protein: number;
  carbs?: number;
  fat?: number;
};
/**
 * Starting goals use the general nutrition-label reference values
 * (2,000 kcal and 50 g protein). They are editable and not personal advice.
 */
export const defaultGoals: NutritionGoals = {
  kcal: 2000,
  protein: 50,
  carbs: 275,
  fat: 78,
};
/** Fills carbs and fat: 30% of energy from fat, the rest of energy from carbs. */
export function macroGoals(g: NutritionGoals) {
  const fat = g.fat ?? Math.round((g.kcal * 0.3) / 9);
  const carbs =
    g.carbs ?? Math.max(0, Math.round((g.kcal - g.protein * 4 - fat * 9) / 4));
  return { kcal: g.kcal, protein: g.protein, carbs, fat };
}

export function dayTotals(entries: DiaryEntry[], day: string) {
  return entries
    .filter((e) => e.day === day)
    .reduce(
      (sum, e) => ({
        kcal: sum.kcal + e.kcal,
        protein: sum.protein + e.protein,
        carbs: sum.carbs + (e.carbs ?? 0),
        fat: sum.fat + (e.fat ?? 0),
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0 },
    );
}
export function mealTotals(entries: DiaryEntry[], day: string, meal: Meal) {
  const items = entries.filter((e) => e.day === day && e.meal === meal);
  return {
    items,
    kcal: items.reduce((sum, e) => sum + e.kcal, 0),
    protein: items.reduce((sum, e) => sum + e.protein, 0),
  };
}
/** A sensible default meal for the current local time. */
export function mealForTime(now = new Date()): Meal {
  const h = now.getHours();
  if (h < 11) return "Breakfast";
  if (h < 16) return "Lunch";
  if (h < 21) return "Dinner";
  return "Snacks";
}
/** Validates a manual entry; returns null when the values cannot be logged. */
const grams = (value: string) =>
  value.trim() ? Number(value.replace(",", ".")) : 0;
export function parseEntry(
  name: string,
  kcal: string,
  protein: string,
  carbs = "",
  fat = "",
) {
  const k = Number(kcal.replace(",", "."));
  if (!name.trim() || !Number.isFinite(k) || k <= 0 || k > 5000) return null;
  const [p, c, f] = [protein, carbs, fat].map(grams);
  if ([p, c, f].some((g) => !Number.isFinite(g) || g < 0 || g > 500))
    return null;
  return {
    name: name.trim().slice(0, 60),
    kcal: Math.round(k),
    protein: Math.round(p),
    carbs: Math.round(c),
    fat: Math.round(f),
  };
}
/** Keeps roughly a year of entries so local storage stays small. */
export function pruneDiary(entries: DiaryEntry[], now = new Date()) {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 400);
  const key = cutoff.toISOString().slice(0, 10);
  return entries.filter((e) => e.day >= key);
}

/** Nutrition for a portion of a packaged food, from its values per 100 g. */
export function portionEntry(
  name: string,
  per100: {
    "energy-kcal_100g"?: number;
    proteins_100g?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
  },
  grams: number,
) {
  const kcal100 = per100["energy-kcal_100g"];
  if (
    kcal100 === undefined ||
    !Number.isFinite(grams) ||
    grams <= 0 ||
    grams > 3000
  )
    return null;
  const f = grams / 100;
  const kcal = Math.round(kcal100 * f);
  if (kcal <= 0 || kcal > 5000) return null;
  return {
    name: `${name.trim().slice(0, 48)} (${Math.round(grams)} g)`,
    kcal,
    protein: Math.round((per100.proteins_100g ?? 0) * f),
    carbs: Math.round((per100.carbohydrates_100g ?? 0) * f),
    fat: Math.round((per100.fat_100g ?? 0) * f),
  };
}

/** Share of the daily calorie goal suggested for each meal. */
export const mealShare: Record<Meal, number> = {
  Breakfast: 0.25,
  Lunch: 0.35,
  Dinner: 0.3,
  Snacks: 0.1,
};
export const mealGoal = (kcal: number, meal: Meal) =>
  Math.round((kcal * mealShare[meal]) / 10) * 10;
