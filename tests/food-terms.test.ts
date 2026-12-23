import { beforeAll, expect, it } from "vitest";
import { recipes } from "../src/data/catalog";
import { searchBasicFoods } from "../src/data/basicFoods";
import { eligible, normalize } from "../src/domain/matching";
import type { Preferences } from "../src/domain/types";
import { loadDictionary } from "../src/i18n/dictionaries";
import { translate } from "../src/i18n/translate";
import {
  isListedAllergy,
  resolveAllergy,
  searchAlternatives,
} from "../src/lib/food-terms";
beforeAll(async () => {
  await Promise.all([loadDictionary("de"), loadDictionary("ru")]);
});
const de = (s: string) => translate(s, "de");
const ru = (s: string) => translate(s, "ru");
it("keeps letters of every script when normalizing", () => {
  expect(normalize("Банан!")).toBe("банан");
  expect(normalize("Crème  brûlée")).toBe("creme brulee");
});
it("finds everyday foods in English and in the app language", () => {
  expect(
    searchBasicFoods("banana", (s) => s, normalize)[0].serving_quantity,
  ).toBe(118);
  expect(searchBasicFoods("банан", ru, normalize)).toHaveLength(1);
  expect(searchBasicFoods("яблоко", ru, normalize)[0].code).toBe("basic:Apple");
  expect(searchBasicFoods("я", ru, normalize)).toEqual([]);
});
it("searches English recipes with translated food names", () => {
  expect(searchAlternatives(["hahnchen"], de)[0]).toContain("chicken");
  expect(searchAlternatives(["curry"], de)[0]).toContain("curry");
});
it("stores a translated allergy under the name recipes use", () => {
  expect(resolveAllergy("Knoblauch", de)).toBe("Garlic");
  expect(resolveAllergy(" Dragonfruit ", de)).toBe("Dragonfruit");
  expect(isListedAllergy("Dragonfruit")).toBe(false);
  const p = {
    diet: "Anything",
    allergies: [],
    customAllergies: [resolveAllergy("Knoblauch", de)],
  } as unknown as Preferences;
  const pasta = recipes.find((r) => r.id === "sunshine-pasta")!;
  expect(eligible(pasta, p)).toBe(false);
  expect(eligible(pasta, { ...p, customAllergies: ["Garlics"] })).toBe(false);
});
