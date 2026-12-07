import { foodFlags, isVegan, isVegetarian } from "./diets";

type CategoryInput = {
  category?: string;
  tags?: string[];
  ingredients: { name: string }[];
  title: string;
  minutes?: number | null;
  instructions?: string;
};
/** Browsing labels overlap. They are not allergen certifications. */
export function recipeCategories(recipe: CategoryInput): string[] {
  const tags = new Set([
    ...(recipe.tags ?? []),
    ...(recipe.category ? [recipe.category] : []),
  ]);
  tags.delete("Under 20 min"); // Recompute time labels from known total duration.
  const mainIngredients = recipe.ingredients
    .map((i) => i.name)
    .filter((name) => !/stock|broth|seasoning|sauce|flavou?r/i.test(name))
    .join(" ");
  const content = recipe.title + " " + mainIngredients;
  if (
    /\b(pasta|spaghetti|linguine|fettucc?ine|penne|macaroni|lasagn[ae]|cannelloni|tagliatelle|ravioli|fusilli)\b/i.test(
      content,
    )
  )
    tags.add("Pasta");
  if (/\b(chicken)\b/i.test(content)) tags.add("Chicken");
  if (/\b(beef)\b/i.test(content)) tags.add("Beef");
  if (
    /\b(salmon|tuna|prawns?|shrimp|cod|haddock|mussels?|squid|sardines?|pilchards?|seafood)\b/i.test(
      content,
    )
  )
    tags.add("Seafood");
  if (/\b(salad|slaw)\b/i.test(recipe.title)) tags.add("Salad");
  if (/\b(soup|broth)\b/i.test(recipe.title)) tags.add("Soup");
  const names = recipe.ingredients.map((i) => i.name);
  const flags = foodFlags(names);
  if (names.length && isVegetarian(flags)) tags.add("Vegetarian");
  if (names.length && isVegan(flags)) tags.add("Vegan");
  if (tags.has("Vegan")) tags.add("Vegetarian");
  if (recipe.minutes != null && recipe.minutes > 0 && recipe.minutes < 20)
    tags.add("Under 20 min");
  const meal = mealTypes.some((m) => m !== "Main course" && tags.has(m));
  if (!meal && recipe.category !== "Miscellaneous") tags.add("Main course");
  if (
    tags.has("High protein") ||
    (flags.protein &&
      !tags.has("Dessert") &&
      (["Beef", "Chicken", "Seafood", "Pork", "Lamb", "Goat"].some((m) =>
        tags.has(m),
      ) ||
        tags.has("Main course")))
  )
    tags.add("Protein-rich");
  tags.delete("High protein");
  if (isQuick(recipe, names.length)) tags.add("Quick & easy");
  return [...tags];
}

/** Known short total time, or few ingredients and short instructions. */
function isQuick(recipe: CategoryInput, ingredientCount: number) {
  if (recipe.minutes != null && recipe.minutes > 0) return recipe.minutes <= 25;
  if (recipe.tags?.includes("Quick")) return true;
  return (
    ingredientCount > 0 &&
    ingredientCount <= 8 &&
    (recipe.instructions?.length ?? Infinity) < 900
  );
}

const cuisineNames: Record<string, string> = {
  France: "French",
  India: "Indian",
  Norway: "Norwegian",
  Netherlands: "Dutch",
  Argentina: "Argentinian",
  Venezuela: "Venezuelan",
  Slovakia: "Slovak",
  "United States": "American",
  Everyday: "",
};
/** Cleans source cuisine labels into adjectives, e.g. France to French. */
export const cuisineLabel = (cuisine: string) =>
  cuisineNames[cuisine] ?? cuisine;

export const mealTypes = [
  "Breakfast",
  "Main course",
  "Starter",
  "Side",
  "Salad",
  "Soup",
  "Dessert",
] as const;

export type FilterGroup = {
  id: string;
  title: string;
  /** "any": one selected option in the group is enough. "all": every one. */
  mode: "any" | "all";
  options: string[];
};
export const filterGroups: FilterGroup[] = [
  { id: "meal", title: "Meal", mode: "any", options: [...mealTypes] },
  {
    id: "main",
    title: "Main ingredient",
    mode: "any",
    options: ["Chicken", "Beef", "Pork", "Lamb", "Seafood", "Pasta"],
  },
  {
    id: "diet",
    title: "Diet",
    mode: "all",
    options: ["Vegetarian", "Vegan", "Protein-rich"],
  },
  {
    id: "cuisine",
    title: "Cuisine",
    mode: "any",
    options: [
      "Italian",
      "French",
      "Spanish",
      "British",
      "American",
      "Mexican",
      "Indian",
      "Chinese",
      "Japanese",
      "Thai",
      "Vietnamese",
      "Turkish",
      "Greek",
      "Moroccan",
      "Jamaican",
      "Mediterranean",
    ],
  },
  {
    id: "more",
    title: "More",
    mode: "all",
    options: ["Quick & easy", "Under 20 min", "Saved"],
  },
];
const groupOf = new Map(
  filterGroups.flatMap((g) => g.options.map((o) => [o, g] as const)),
);

/**
 * Options in the same "any" group widen the result (Chicken or Beef); separate
 * groups narrow it (Chicken and Italian). "Saved" checks the saved list.
 */
export function matchesFilters(
  recipe: { categories: string[]; cuisine?: string },
  selected: string[],
  saved: boolean,
) {
  const has = (f: string) =>
    f === "Saved"
      ? saved
      : recipe.categories.includes(f) ||
        cuisineLabel(recipe.cuisine ?? "") === f;
  const byGroup = new Map<FilterGroup | undefined, string[]>();
  for (const f of selected) {
    const g = groupOf.get(f);
    byGroup.set(g, [...(byGroup.get(g) ?? []), f]);
  }
  for (const [g, fs] of byGroup) {
    const ok = g && g.mode === "any" ? fs.some(has) : fs.every(has);
    if (!ok) return false;
  }
  return true;
}
