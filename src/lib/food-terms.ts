import { basicFoodNames } from "@/data/basicFoods";
import { ingredients } from "@/data/catalog";
import { otherAllergies } from "@/data/foodPreferences";
import { normalize } from "@/domain/matching";
import { filterGroups } from "@/domain/recipe-categories";
import { allergens } from "@/domain/types";

type Translate = (text: string) => string;

const terms = [
  ...new Set([
    ...ingredients.map((i) => i.name),
    ...basicFoodNames,
    ...otherAllergies,
    ...allergens,
    ...filterGroups.flatMap((g) => g.options),
  ]),
];

/** "Cooked pasta" is stored in recipes as "pasta". */
const core = (name: string) =>
  normalize(name).replace(/^(cooked|baby|firm|fresh|cherry) /, "");

/**
 * Recipe data is in English. For each word of a search, the English food and
 * cuisine names whose translation starts with it: "nudeln" also finds "pasta".
 */
export function searchAlternatives(words: string[], t: Translate): string[][] {
  return words.map((word) => {
    if (word.length < 2) return [word];
    const found = terms.filter((name) => {
      const translated = normalize(t(name));
      return (
        translated !== normalize(name) &&
        (translated.startsWith(word) || translated.includes(" " + word))
      );
    });
    return [...new Set([word, ...found.map(core)])];
  });
}

/**
 * The English name for an allergy typed in the app language, so recipes are
 * checked against it. Text that is not on any list is returned unchanged.
 */
export function resolveAllergy(text: string, t: Translate) {
  const typed = normalize(text);
  return (
    terms.find(
      (name) => normalize(name) === typed || normalize(t(name)) === typed,
    ) ?? text.trim().slice(0, 80)
  );
}

const listed = new Set(terms.map(normalize));
/** Free text the recipe check may not recognise. */
export const isListedAllergy = (name: string) => listed.has(normalize(name));
