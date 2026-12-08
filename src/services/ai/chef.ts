import { z } from "zod";
import { kitchenAI } from "./client";
import { useLanguage } from "@/i18n";
import type { CookRecipe } from "@/domain/cook-recipe";

const result = z.object({ answer: z.string().min(1).max(1500) });
export type ChefTurn = { q: string; a: string };

/** Plain-text recipe for the AI, capped to the request limit. */
export function recipeText(recipe: CookRecipe) {
  return [
    recipe.title,
    `Serves ${recipe.servings}${recipe.minutes ? `, about ${recipe.minutes} min` : ""}`,
    "Ingredients:",
    ...recipe.ingredients.map((i) => `- ${i.amount} ${i.name}`.replace(/\s+/g, " ")),
    "Method:",
    ...recipe.steps.map((s, n) => `${n + 1}. ${s.body}`),
  ]
    .join("\n")
    .slice(0, 12000);
}

export async function askChef(
  recipe: CookRecipe,
  question: string,
  history: ChefTurn[] = [],
  step?: number,
) {
  const current = step === undefined ? undefined : recipe.steps[step];
  const data = result.parse(
    await kitchenAI({
      action: "chef",
      language: useLanguage.getState().language,
      question: question.trim().slice(0, 500),
      recipe: recipeText(recipe),
      ...(current ? { step: `Step ${step! + 1}: ${current.body}`.slice(0, 2000) } : {}),
      history: history.slice(-4).map((t) => ({ q: t.q.slice(0, 500), a: t.a.slice(0, 1500) })),
    }),
  );
  return data.answer;
}
