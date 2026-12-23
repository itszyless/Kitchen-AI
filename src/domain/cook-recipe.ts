import { parseAmount } from "./nutrition-estimate";
import type { Recipe } from "./types";

/**
 * One shape for every recipe the app can open and cook: the curated
 * catalog, community recipes from TheMealDB and recipes created with AI.
 */
export type CookIngredient = {
  name: string;
  /** Amount for the base servings, e.g. "200 g" or "1 small, diced". */
  amount: string;
  /** Catalog ingredient id, when the ingredient is in the pantry catalog. */
  ingredientId?: string;
  optional?: boolean;
};
export type CookStep = {
  title: string;
  body: string;
  tip?: string;
  /** Suggested timer in seconds, 0 when the step has none. */
  seconds: number;
};
export type CookNutrition = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** True when the values are estimated rather than taken from the recipe. */
  estimate: boolean;
};
export type CookRecipe = {
  id: string;
  source: "catalog" | "library" | "ai";
  title: string;
  subtitle?: string;
  image?: string;
  minutes: number | null;
  servings: number;
  cuisine?: string;
  ingredients: CookIngredient[];
  steps: CookStep[];
  nutrition: CookNutrition | null;
};

const glyphs: [number, string][] = [
  [0.125, "⅛"],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
];
/** 1.5 becomes "1½", 0.33 becomes "⅓", 12.4 becomes "12". */
export function formatAmount(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "";
  if (value >= 10) return String(Math.round(value));
  const whole = Math.floor(value);
  const rest = value - whole;
  const near = glyphs.find(([v]) => Math.abs(v - rest) < 0.06);
  if (rest < 0.06) return String(whole);
  if (rest > 0.94) return String(whole + 1);
  if (near) return (whole ? String(whole) : "") + near[1];
  return String(Math.round(value * 10) / 10);
}

/** "1 cups" reads wrong after halving; "1 cup" and "2 cups" do not. */
function agree(unit: string, value: number) {
  if (value <= 1)
    return unit.replace(
      /^(cup|can|tablespoon|teaspoon|clove|slice|stick|pound|ounce|sprig|jar|tin|packet|handful|stalk)s\b/i,
      "$1",
    );
  return unit.replace(
    /^(cup|can|tablespoon|teaspoon|clove|slice|stick|pound|ounce|sprig|jar|packet|handful|stalk)\b/i,
    (w) => w + "s",
  );
}
/** Scales the leading number of a free-text measure: "2 tbsp" x1.5 is "3 tbsp". */
export function scaleMeasure(measure: string, factor: number) {
  if (factor === 1 || !measure.trim()) return measure;
  const parsed = parseAmount(measure);
  if (!parsed) return measure;
  // Weights glued to the number keep their unit: "800g" -> "1200g".
  const glued = measure.trim().match(/^[\d.,/½¼¾⅓⅔⅛\s-]+(g|kg|ml|l)\b/i);
  const value = parsed.value * factor;
  const amount = formatAmount(value);
  return glued
    ? amount + glued[1] + parsed.rest.slice(glued[1].length)
    : `${amount} ${agree(parsed.rest, value)}`.trim();
}

export function fromCatalog(
  r: Recipe,
  names: Record<string, string>,
): CookRecipe {
  return {
    id: r.id,
    source: "catalog",
    title: r.title,
    subtitle: r.subtitle,
    image: r.image,
    minutes: r.minutes || null,
    servings: r.servings,
    cuisine: r.cuisine,
    ingredients: r.ingredients.map((i) => ({
      name: names[i.ingredientId] ?? i.ingredientId,
      amount:
        i.unit === "piece"
          ? formatAmount(i.quantity)
          : `${formatAmount(i.quantity)} ${i.unit}`,
      ingredientId: i.ingredientId,
      optional: i.optional,
    })),
    steps: r.steps.map((s) => ({ ...s, seconds: s.seconds ?? 0 })),
    nutrition:
      r.calories > 0
        ? {
            kcal: r.calories,
            protein: r.protein,
            carbs: r.carbs ?? 0,
            fat: r.fat ?? 0,
            estimate: false,
          }
        : null,
  };
}

/** Words of an ingredient name that a step is likely to mention. */
function nameKeys(name: string) {
  const words = name
    .toLowerCase()
    .replace(/[^a-zÀ-ɏ ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
  const skip =
    /^(fresh|ground|dried|chopped|large|small|medium|extra|virgin|plain|light|dark|red|green|white|black|yellow|sweet|whole|free|range|raw|cooked|boneless|skinless|finely|minced|sliced|tinned|canned|frozen|unsalted|salted|baby|ripe|hot|cold|warm|pure)$/;
  const core = words.filter((w) => !skip.test(w));
  return core.length ? core : words;
}

/** Ingredients a step mentions, in recipe order. */
export function ingredientsInStep(
  step: CookStep,
  ingredients: CookIngredient[],
) {
  const text = (" " + step.title + " " + step.body + " ").toLowerCase();
  return ingredients.filter((i) =>
    nameKeys(i.name).some((w) => {
      const stem = w.replace(/(es|s)$/, "");
      return stem.length > 2 && new RegExp(`[^a-z]${stem}`).test(text);
    }),
  );
}
