import { z } from "zod";
import { ingredients } from "@/data/catalog";
import { normalize } from "@/domain/matching";
import { canonicalFood } from "@/domain/foods";
import type { RecognitionCandidate } from "./provider";
export const recognitionSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(100),
        brand: z.string().max(100).default(""),
        count: z.number().int().min(1).max(100).default(1),
        confidence: z.number().min(0).max(1),
        // Newer function versions also return a plain grocery name.
        generic: z.string().trim().max(60).optional(),
      }),
    )
    .max(50),
});
export function recognitionCandidates(value: unknown): RecognitionCandidate[] {
  return recognitionSchema.parse(value).items.map((item, index) => {
    // Match the plain food (never the brand) against the ingredient catalogue,
    // using canonical names so "cherry tomatoes" finds "tomato".
    const plain = item.generic || item.name;
    const canonical =
      ingredients.find((i) =>
        [i.name, ...i.aliases].some(
          (name) => normalize(name) === normalize(plain),
        ),
      ) ??
      ingredients.find((i) =>
        [i.name, ...i.aliases].some(
          (name) => canonicalFood(name) === canonicalFood(plain),
        ),
      );
    return {
      item: {
        id: `scan-${Date.now()}-${index}`,
        ingredientId: canonical?.id ?? `private-scan-${Date.now()}-${index}`,
        name: [item.brand, item.name].filter(Boolean).join(" "),
        quantity: item.count,
        unit: "piece",
      },
      confidence: item.confidence,
      alternatives: [],
    };
  });
}
