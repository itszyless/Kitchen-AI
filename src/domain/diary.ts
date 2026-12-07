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
  recipeId?: string;
};
export type NutritionGoals = { kcal: number; protein: number };
/**
 * Starting goals use the general nutrition-label reference values
 * (2,000 kcal and 50 g protein). They are editable and not personal advice.
 */
export const defaultGoals: NutritionGoals = { kcal: 2000, protein: 50 };

export function dayTotals(entries: DiaryEntry[], day: string) {
  return entries
    .filter((e) => e.day === day)
    .reduce(
      (sum, e) => ({ kcal: sum.kcal + e.kcal, protein: sum.protein + e.protein }),
      { kcal: 0, protein: 0 },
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
export function parseEntry(name: string, kcal: string, protein: string) {
  const k = Number(kcal.replace(",", "."));
  const p = protein.trim() ? Number(protein.replace(",", ".")) : 0;
  if (!name.trim() || !Number.isFinite(k) || k <= 0 || k > 5000) return null;
  if (!Number.isFinite(p) || p < 0 || p > 500) return null;
  return { name: name.trim().slice(0, 60), kcal: Math.round(k), protein: Math.round(p) };
}
/** Keeps roughly a year of entries so local storage stays small. */
export function pruneDiary(entries: DiaryEntry[], now = new Date()) {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 400);
  const key = cutoff.toISOString().slice(0, 10);
  return entries.filter((e) => e.day >= key);
}
