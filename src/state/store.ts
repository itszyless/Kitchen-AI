import { addHistory, dayKey, FoodHistory } from "@/domain/activity";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import {
  PantryItem,
  Preferences,
  RecipeIngredient,
  ShoppingItem,
} from "@/domain/types";
import { mergeShopping } from "@/domain/matching";
import {
  DiaryEntry,
  NutritionGoals,
  defaultGoals,
  pruneDiary,
} from "@/domain/diary";
import { createId } from "@/domain/id";
import { ingredientById } from "@/data/catalog";
import type { Body } from "@/domain/goals";
import {
  chests,
  chestState,
  periodKey,
  SHIELD_PRICE,
  MAX_SHIELDS,
  type ChestId,
} from "@/domain/rewards";
export const initialPreferences: Preferences = {
  country: getLocales()[0]?.regionCode || "US",
  allergies: [],
  diet: "Anything",
  skill: "Getting started",
  minutes: 30,
  household: 2,
  dislikes: [],
};
type CookState = {
  hydrated: boolean;
  storageError: boolean;
  onboarded: boolean;
  onboardingAnswered: number[];
  answerOnboarding: (step: number, answered?: boolean) => void;
  preferences: Preferences;
  pantry: PantryItem[];
  saved: string[];
  shopping: ShoppingItem[];
  theme: "system" | "light" | "dark";
  completed: number;
  foodHistory: FoodHistory[];
  cookedDays: string[];
  shoppingHintSeen: boolean;
  diary: DiaryEntry[];
  goals: NutritionGoals;
  diamonds: number;
  chestClaims: Partial<Record<ChestId, string>>;
  shields: number;
  shieldDays: string[];
  claimChest: (id: ChestId) => void;
  buyShield: () => void;
  spendShield: (day: string) => void;
  logFood: (entry: Omit<DiaryEntry, "id">) => void;
  removeFood: (id: string) => void;
  restoreFood: (entry: DiaryEntry) => void;
  setGoals: (goals: Partial<NutritionGoals>) => void;
  body: Body | null;
  targetWeightKg: number | null;
  units: "metric" | "imperial";
  healthRequested: boolean;
  setBody: (body: Body, target: number | null) => void;
  setUnits: (units: "metric" | "imperial") => void;
  setHealthRequested: (value: boolean) => void;
  markShoppingHint: () => void;
  removeShopping: (index: number) => void;
  restoreShopping: (item: ShoppingItem, index?: number) => void;
  setHydrated: () => void;
  setStorageError: () => void;
  updatePreferences: (p: Partial<Preferences>) => void;
  finishOnboarding: () => void;
  addPantry: (items: PantryItem[]) => void;
  updatePantry: (id: string, p: Partial<PantryItem>) => void;
  removePantry: (id: string) => void;
  restorePantry: (item: PantryItem) => void;
  toggleSaved: (id: string) => void;
  addShopping: (items: RecipeIngredient[]) => void;
  toggleShopping: (index: number) => void;
  /** Moves ticked shopping items into the pantry. */
  stockShopping: () => void;
  setTheme: (t: CookState["theme"]) => void;
  complete: () => void;
};
export const useCook = create<CookState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      storageError: false,
      onboarded: false,
      onboardingAnswered: [],
      answerOnboarding: (step, answered = true) =>
        set((s) => ({
          onboardingAnswered: answered
            ? [...new Set([...s.onboardingAnswered, step])]
            : s.onboardingAnswered.filter((value) => value !== step),
        })),
      preferences: initialPreferences,
      pantry: [],
      saved: [],
      shopping: [],
      theme: "light",
      completed: 0,
      foodHistory: [],
      cookedDays: [],
      shoppingHintSeen: false,
      diary: [],
      goals: defaultGoals,
      diamonds: 0,
      chestClaims: {},
      shields: 0,
      shieldDays: [],
      claimChest: (id) =>
        set((s) => {
          const chest = chests.find((c) => c.id === id);
          if (
            !chest ||
            chestState(id, s.chestClaims, s.diary, s.cookedDays) !== "claimable"
          )
            return s;
          return {
            diamonds: s.diamonds + chest.reward,
            chestClaims: { ...s.chestClaims, [id]: periodKey(id) },
          };
        }),
      buyShield: () =>
        set((s) =>
          s.diamonds >= SHIELD_PRICE && s.shields < MAX_SHIELDS
            ? { diamonds: s.diamonds - SHIELD_PRICE, shields: s.shields + 1 }
            : s,
        ),
      spendShield: (day) =>
        set((s) =>
          s.shields > 0 && !s.shieldDays.includes(day)
            ? {
                shields: s.shields - 1,
                shieldDays: [...s.shieldDays, day].slice(-30),
              }
            : s,
        ),
      logFood: (entry) =>
        set((s) => ({
          diary: pruneDiary([
            ...s.diary,
            { at: new Date().toISOString(), ...entry, id: createId("food") },
          ]),
        })),
      removeFood: (id) =>
        set((s) => ({ diary: s.diary.filter((e) => e.id !== id) })),
      restoreFood: (entry) =>
        set((s) =>
          s.diary.some((e) => e.id === entry.id)
            ? s
            : { diary: [...s.diary, entry] },
        ),
      body: null,
      targetWeightKg: null,
      units: "metric",
      healthRequested: false,
      setBody: (body, targetWeightKg) => set({ body, targetWeightKg }),
      setUnits: (units) => set({ units }),
      setHealthRequested: (healthRequested) => set({ healthRequested }),
      setGoals: (goals) => set((s) => ({ goals: { ...s.goals, ...goals } })),
      markShoppingHint: () => set({ shoppingHintSeen: true }),
      restoreShopping: (item, index) =>
        set((s) => {
          if (
            s.shopping.some(
              (i) =>
                i.ingredientId === item.ingredientId && i.unit === item.unit,
            )
          )
            return s;
          const shopping = [...s.shopping];
          shopping.splice(index ?? shopping.length, 0, item);
          return { shopping };
        }),
      removeShopping: (index) =>
        set((s) => ({ shopping: s.shopping.filter((_, n) => n !== index) })),
      setHydrated: () => set({ hydrated: true }),
      setStorageError: () => set({ storageError: true, hydrated: true }),
      updatePreferences: (p) =>
        set((s) => ({ preferences: { ...s.preferences, ...p } })),
      finishOnboarding: () => set({ onboarded: true }),
      addPantry: (items) =>
        set((s) => {
          const pantry = s.pantry.map((i) => ({ ...i }));
          for (const item of items) {
            const old = pantry.find(
              (i) =>
                i.ingredientId === item.ingredientId &&
                i.unit === item.unit &&
                i.expires === item.expires,
            );
            if (old) old.quantity += item.quantity;
            else pantry.push(item);
          }
          return { pantry, foodHistory: addHistory(s.foodHistory, items) };
        }),
      updatePantry: (id, p) =>
        set((s) => ({
          pantry: s.pantry.map((i) =>
            i.id === id ? { ...i, ...p, id: i.id } : i,
          ),
        })),
      restorePantry: (item) =>
        set((s) =>
          s.pantry.some((i) => i.id === item.id)
            ? s
            : { pantry: [...s.pantry, item] },
        ),
      removePantry: (id) =>
        set((s) => ({ pantry: s.pantry.filter((i) => i.id !== id) })),
      toggleSaved: (id) =>
        set((s) => ({
          saved: s.saved.includes(id)
            ? s.saved.filter((i) => i !== id)
            : [...s.saved, id],
        })),
      addShopping: (items) =>
        set((s) => ({ shopping: mergeShopping(s.shopping, items) })),
      stockShopping: () => {
        const bought = get().shopping.filter((i) => i.checked);
        if (!bought.length) return;
        get().addPantry(
          bought.map((i) => ({
            id: createId(i.ingredientId),
            ingredientId: i.ingredientId,
            name: ingredientById[i.ingredientId]?.name || i.ingredientId,
            quantity: i.quantity,
            unit: i.unit,
          })),
        );
        set((s) => ({ shopping: s.shopping.filter((i) => !i.checked) }));
      },
      toggleShopping: (index) =>
        set((s) => ({
          shopping: s.shopping.map((i, n) =>
            n === index ? { ...i, checked: !i.checked } : i,
          ),
        })),
      setTheme: (theme) => set({ theme }),
      complete: () =>
        set((s) => ({
          completed: s.completed + 1,
          cookedDays: [...new Set([...s.cookedDays, dayKey()])],
        })),
    }),
    {
      name: "cook-local-v1",
      // One-time reset of the development test data requested before onboarding QA.
      version: 2,
      migrate: () => ({
        onboarded: false,
        preferences: initialPreferences,
        pantry: [],
        saved: [],
        shopping: [],
        theme: "light" as const,
        completed: 0,
        foodHistory: [],
        cookedDays: [],
        shoppingHintSeen: false,
      }),
      storage: createJSONStorage(() => ({
        getItem: AsyncStorage.getItem,
        setItem: async (k, v) => {
          try {
            await AsyncStorage.setItem(k, v);
          } catch {
            useCook.getState().setStorageError();
          }
        },
        removeItem: AsyncStorage.removeItem,
      })),
      partialize: (s) => ({
        onboarded: s.onboarded,
        onboardingAnswered: s.onboardingAnswered,
        preferences: s.preferences,
        pantry: s.pantry,
        saved: s.saved,
        shopping: s.shopping,
        theme: s.theme,
        completed: s.completed,
        foodHistory: s.foodHistory,
        cookedDays: s.cookedDays,
        shoppingHintSeen: s.shoppingHintSeen,
        diary: s.diary,
        goals: s.goals,
        diamonds: s.diamonds,
        chestClaims: s.chestClaims,
        shields: s.shields,
        shieldDays: s.shieldDays,
        body: s.body,
        targetWeightKg: s.targetWeightKg,
        units: s.units,
        healthRequested: s.healthRequested,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) useCook.getState().setStorageError();
        else state?.setHydrated();
      },
    },
  ),
);
