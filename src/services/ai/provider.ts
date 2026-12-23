import type { PantryItem } from "@/domain/types";

/** One food recognised in a photo. The cook reviews every item before it is saved. */
export type RecognitionCandidate = {
  item: PantryItem;
  confidence: number;
  alternatives: string[];
};
