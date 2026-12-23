import { router } from "expo-router";
import { libraryKcal, type LibraryRecipe } from "@/domain/library";
import type { Recipe } from "@/domain/types";

export const libraryMeta = (r: LibraryRecipe) =>
  [
    r.minutes ? r.minutes + " min" : "",
    libraryKcal(r) ? libraryKcal(r) + " kcal" : "",
    r.cuisine || (r.category === "Miscellaneous" ? "" : r.category),
  ]
    .filter(Boolean)
    .slice(0, 2)
    .join(" · ");
export const catalogMeta = (r: Recipe) =>
  [r.minutes + " min", r.calories > 0 ? r.calories + " kcal" : ""]
    .filter(Boolean)
    .join(" · ");

export const openLibrary = (id: string) =>
  router.push({ pathname: "/library/[id]", params: { id } });
export const openCatalog = (id: string) =>
  router.push({ pathname: "/recipe/[id]", params: { id } });
export const openAI = (id: string) =>
  router.push({ pathname: "/ai/[id]", params: { id } });
