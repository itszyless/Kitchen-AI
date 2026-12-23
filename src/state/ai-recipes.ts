import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CookRecipe } from "@/domain/cook-recipe";

export type AIRecipe = CookRecipe & {
  source: "ai";
  createdAt: number;
  request?: string;
  allergens: string[];
  fromPantry: string[];
};

/** Recipes created with AI, kept on this device (newest first, at most 30). */
export const useAIRecipes = create<{
  recipes: AIRecipe[];
  add: (recipe: AIRecipe) => void;
  remove: (id: string) => void;
  /** Puts a deleted recipe back in its place. */
  restore: (recipe: AIRecipe) => void;
}>()(
  persist(
    (set) => ({
      recipes: [],
      add: (recipe) =>
        set((s) => ({
          recipes: [
            recipe,
            ...s.recipes.filter((r) => r.id !== recipe.id),
          ].slice(0, 30),
        })),
      restore: (recipe) =>
        set((s) => ({
          recipes: [
            ...s.recipes.filter((r) => r.id !== recipe.id),
            recipe,
          ].sort((a, b) => b.createdAt - a.createdAt),
        })),
      remove: (id) =>
        set((s) => ({ recipes: s.recipes.filter((r) => r.id !== id) })),
    }),
    {
      name: "cook-ai-recipes-v1",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
