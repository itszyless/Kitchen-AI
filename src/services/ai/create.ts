import { z } from "zod";
import { kitchenAI } from "./client";
import { useLanguage } from "@/i18n";
import { useCook } from "@/state/store";
import { useAIRecipes, type AIRecipe } from "@/state/ai-recipes";
import { ingredientById } from "@/data/catalog";
import { fitsPreference, foodFlags, hasCustomAllergy } from "@/domain/diets";
import { estimateRecipe } from "@/domain/nutrition-estimate";
import { allergens as allergenList, type Allergen } from "@/domain/types";

const result = z.object({
  title: z.string().min(2).max(90),
  subtitle: z.string().max(160).default(""),
  cuisine: z.string().max(40).default(""),
  minutes: z.number().int().min(5).max(600),
  servings: z.number().int().min(1).max(12),
  ingredients: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        en: z.string().max(80).default(""),
        amount: z.string().max(40),
        grams: z.number().min(0).max(5000).default(0),
        fromPantry: z.boolean().default(false),
      }),
    )
    .min(2)
    .max(25),
  steps: z
    .array(
      z.object({
        title: z.string().min(1).max(60),
        body: z.string().min(1).max(700),
        tip: z.string().max(300).optional(),
        seconds: z.number().int().min(0).max(14400).default(0),
      }),
    )
    .min(2)
    .max(14),
  nutrition: z.object({
    kcal: z.number().min(30).max(2500),
    protein: z.number().min(0).max(250),
    carbs: z.number().min(0).max(400),
    fat: z.number().min(0).max(250),
  }),
  allergens: z.array(z.string().max(40)).max(15).default([]),
});

/** Writes a new recipe from the pantry and preferences, then keeps it on this device. */
export async function createRecipe(
  request: string,
  extra: string[] = [],
): Promise<AIRecipe> {
  const { pantry, preferences: p } = useCook.getState();
  const names = [
    ...new Set([
      ...pantry.map((i) => ingredientById[i.ingredientId]?.name ?? i.name),
      ...extra.map((x) => x.trim()).filter(Boolean),
    ]),
  ].slice(0, 150);
  const data = result.parse(
    await kitchenAI({
      action: "create",
      language: useLanguage.getState().language,
      pantry: names.map((n) => n.slice(0, 100)),
      ...(request.trim() ? { request: request.trim().slice(0, 300) } : {}),
      preferences: {
        diet: p.diet,
        allergies: [...p.allergies, ...(p.customAllergies ?? [])].slice(0, 30),
        dislikes: p.dislikes
          .map((id) => ingredientById[id]?.name ?? id)
          .slice(0, 30),
        skill: p.skill,
        minutes: Math.min(600, Math.max(5, p.minutes || 30)),
        household: Math.min(20, Math.max(1, p.household || 2)),
        country: p.country,
      },
    }),
  );
  // The model is asked to respect allergies and diet. The app checks again
  // with its own ingredient rules on the English names, and keeps every
  // allergen either side finds.
  const english = data.ingredients.map((i) => i.en || i.name);
  const flags = foodFlags(english);
  const declared = [
    ...new Set([
      ...data.allergens.filter((a): a is Allergen =>
        (allergenList as readonly string[]).includes(a),
      ),
      ...flags.allergens,
    ]),
  ];
  const allNames = [...english, ...data.ingredients.map((i) => i.name)];
  const conflict =
    p.allergies.some((a) => declared.includes(a)) ||
    (p.customAllergies ?? []).some((a) => hasCustomAllergy(allNames, a)) ||
    p.dislikes.some((id) =>
      hasCustomAllergy(allNames, ingredientById[id]?.name ?? id),
    ) ||
    [
      ...(p.foodPreferences ?? []),
      ...(p.diet === "Anything" ? [] : [p.diet]),
    ].some((pref) => !fitsPreference(pref, flags));
  if (conflict)
    throw new Error(
      "That idea didn’t fit your allergy settings. Please try again.",
    );
  // Nutrition from the app's food table when it recognises most ingredients;
  // otherwise the model's estimate.
  const local = estimateRecipe(
    data.ingredients
      .filter((i) => i.grams > 0)
      .map((i) => ({ name: i.en || i.name, measure: `${i.grams} g` })),
    "",
    data.servings,
  );
  const nutrition =
    local.coverage >= 0.75 && local.kcal >= 60
      ? {
          kcal: local.kcal,
          protein: local.protein,
          carbs: local.carbs,
          fat: local.fat,
        }
      : data.nutrition;
  const recipe: AIRecipe = {
    id: `ai-${Date.now().toString(36)}`,
    source: "ai",
    title: data.title,
    subtitle: data.subtitle || undefined,
    cuisine: data.cuisine || undefined,
    minutes: data.minutes,
    servings: data.servings,
    ingredients: data.ingredients.map((i) => ({
      name: i.name,
      amount: i.amount,
    })),
    steps: data.steps.map((s) => ({
      title: s.title,
      body: s.body,
      tip: s.tip || undefined,
      seconds: s.seconds,
    })),
    nutrition: { ...nutrition, estimate: true },
    createdAt: Date.now(),
    request: request.trim() || undefined,
    allergens: declared,
    fromPantry: data.ingredients.filter((i) => i.fromPantry).map((i) => i.name),
  };
  useAIRecipes.getState().add(recipe);
  return recipe;
}
