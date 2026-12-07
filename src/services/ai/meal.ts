import { z } from "zod";
import { create } from "zustand";

export const mealEstimateSchema = z.object({
  name: z.string().trim().max(100),
  confidence: z.number().min(0).max(1),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        grams: z.number().min(0).max(3000),
        kcal: z.number().min(0).max(5000),
        protein: z.number().min(0).max(500),
        carbs: z.number().min(0).max(800),
        fat: z.number().min(0).max(500),
      }),
    )
    .max(15),
});
export type MealEstimate = z.infer<typeof mealEstimateSchema>;
export type MealComponent = MealEstimate["items"][number];

/** Sums the components that are still included. */
export function estimateTotals(items: MealComponent[]) {
  return items.reduce(
    (sum, i) => ({
      kcal: sum.kcal + i.kcal,
      protein: sum.protein + i.protein,
      carbs: sum.carbs + i.carbs,
      fat: sum.fat + i.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

/** The last meal photo estimate, kept in memory until it is logged. */
export const useMealScan = create<{
  estimate: MealEstimate | null;
  photo: string | null;
  set: (estimate: MealEstimate, photo: string) => void;
  clear: () => void;
}>((set) => ({
  estimate: null,
  photo: null,
  set: (estimate, photo) => set({ estimate, photo }),
  clear: () => set({ estimate: null, photo: null }),
}));
