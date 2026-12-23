import { isListedAllergy } from "@/lib/food-terms";
import { T } from "./ui";

/** Says so when a typed allergy may not be recognised in recipes. */
export function AllergyNote({ names }: { names?: string[] }) {
  const unknown = (names ?? []).filter((name) => !isListedAllergy(name));
  return unknown.length ? (
    <T size={14} accessibilityRole="alert">
      {`${unknown.join(", ")}: not on our list, so recipes may still contain it. Check every ingredient list.`}
    </T>
  ) : null;
}
