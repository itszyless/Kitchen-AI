import { useEffect } from "react";
import { create } from "zustand";
import type { PantryItem, Preferences } from "@/domain/types";
import { canonicalFood, countCovered } from "@/domain/foods";
import {
  libraryEligible,
  librarySearchText,
  type LibraryMethod,
  type LibraryRecipe,
} from "@/domain/library";

/**
 * The community library is about a megabyte of text, so it lives in its own
 * chunks: a light index for browsing and the full methods for reading. Both
 * load once, on demand, and stay in memory.
 */
type Methods = Record<string, string[]>;
const useStore = create<{
  recipes: LibraryRecipe[] | null;
  byId: Map<string, LibraryRecipe>;
  methods: Methods | null;
  failed: boolean;
}>(() => ({ recipes: null, byId: new Map(), methods: null, failed: false }));

let indexTask: Promise<void> | null = null;
let methodsTask: Promise<void> | null = null;

export function loadLibrary() {
  indexTask ??= import("@/data/libraryIndex.json")
    .then((module) => {
      const recipes = module.default.map((r) => {
        const ingredients = r.ingredients.map(([name, measure]) => ({
          name,
          measure,
        }));
        return {
          ...r,
          ingredients,
          searchText: librarySearchText({ ...r, ingredients }),
        };
      }) as LibraryRecipe[];
      useStore.setState({
        recipes,
        byId: new Map(recipes.map((r) => [r.id, r])),
        failed: false,
      });
    })
    .catch(() => {
      indexTask = null;
      useStore.setState({ failed: true });
    });
  return indexTask;
}
function loadMethods() {
  methodsTask ??= import("@/data/libraryMethods.json")
    .then((module) =>
      useStore.setState({ methods: module.default as Methods, failed: false }),
    )
    .catch(() => {
      methodsTask = null;
      useStore.setState({ failed: true });
    });
  return methodsTask;
}
/** Try again after a failed download, for example once the network is back. */
export const retryLibrary = () => {
  useStore.setState({ failed: false });
  void loadLibrary();
};

const eligibleCache = new WeakMap<Preferences, LibraryRecipe[]>();
/** Recipes that fit the cook's allergies and diet. Shared by every screen. */
export function eligibleLibrary(
  recipes: LibraryRecipe[],
  preferences: Preferences,
) {
  let hit = eligibleCache.get(preferences);
  if (!hit) {
    hit = recipes.filter((r) => libraryEligible(r, preferences));
    eligibleCache.set(preferences, hit);
  }
  return hit;
}

const coverageCache = new WeakMap<PantryItem[], Map<string, number>>();
/** For each recipe, how many of its foods are in the pantry. Shared like above. */
export function libraryCoverage(
  recipes: LibraryRecipe[],
  pantry: PantryItem[],
) {
  let hit = coverageCache.get(pantry);
  if (!hit) {
    const names = [...new Set(pantry.map((i) => canonicalFood(i.name)))].filter(
      Boolean,
    );
    hit = new Map(
      names.length
        ? recipes.map((r) => [r.id, countCovered(r.foods, names)])
        : [],
    );
    coverageCache.set(pantry, hit);
  }
  return hit;
}

/** All community recipes, or null while they load. */
export function useLibrary() {
  const recipes = useStore((s) => s.recipes);
  const failed = useStore((s) => s.failed);
  useEffect(() => {
    void loadLibrary();
  }, []);
  return { recipes, failed };
}

/** One recipe with its method. `loading` is false once the answer is final. */
export function useLibraryRecipe(id: string | undefined): {
  recipe: LibraryRecipe | null;
  method: LibraryMethod | null;
  loading: boolean;
  failed: boolean;
} {
  const recipe = useStore((s) => (id ? (s.byId.get(id) ?? null) : null));
  const row = useStore((s) => (id ? (s.methods?.[id] ?? null) : null));
  const indexed = useStore((s) => s.recipes !== null);
  const read = useStore((s) => s.methods !== null);
  const failed = useStore((s) => s.failed);
  useEffect(() => {
    if (!id) return;
    void loadLibrary();
    void loadMethods();
  }, [id, failed]);
  return {
    recipe,
    method: row ? { instructions: row[0], sourceUrl: row[1] } : null,
    loading: Boolean(id) && !failed && (!indexed || (Boolean(recipe) && !read)),
    failed,
  };
}
