import { normalize } from "./matching";

/**
 * Canonical food names so that "Cherry tomatoes", "tomatoes" and "Baby plum
 * tomatoes" all match the same pantry item. Rule based and deterministic so it
 * works offline and is testable; AI scan results pass through the same path.
 */
const descriptors = new Set(
  (
    "fresh frozen dried chopped diced sliced minced grated crushed ground whole " +
    "large small medium baby mini organic free range skinless boneless raw cooked " +
    "tinned canned can jar of the a an finely roughly thinly peeled unsalted salted " +
    "plain lean extra virgin light dark ripe young mature shredded"
  ).split(" "),
);
const synonyms: Record<string, string> = {
  aubergine: "eggplant",
  courgette: "zucchini",
  coriander: "cilantro",
  scallion: "spring onion",
  "green onion": "spring onion",
  capsicum: "bell pepper",
  "red pepper": "bell pepper",
  "green pepper": "bell pepper",
  "yellow pepper": "bell pepper",
  pepper: "black pepper",
  prawn: "shrimp",
  "king prawn": "shrimp",
  "garbanzo bean": "chickpea",
  "minced beef": "ground beef",
  "beef mince": "ground beef",
  mince: "ground beef",
  "plum tomato": "tomato",
  "cherry tomato": "tomato",
  "beef tomato": "tomato",
  "vine tomato": "tomato",
  "red onion": "onion",
  "white onion": "onion",
  "yellow onion": "onion",
  shallot: "onion",
  "chicken breast": "chicken",
  "chicken thigh": "chicken",
  "chicken leg": "chicken",
  "chicken fillet": "chicken",
  "all purpose flour": "flour",
  "self raising flour": "flour",
  "plain flour": "flour",
  "double cream": "cream",
  "single cream": "cream",
  "heavy cream": "cream",
  "whipping cream": "cream",
  "parmesan cheese": "parmesan",
  "parmigiano reggiano": "parmesan",
  "cheddar cheese": "cheddar",
  "mozzarella ball": "mozzarella",
  "greek yoghurt": "greek yogurt",
  yoghurt: "yogurt",
  "natural yogurt": "yogurt",
  "spaghetti noodle": "spaghetti",
  "basmati rice": "rice",
  "long grain rice": "rice",
  "jasmine rice": "rice",
  "white rice": "rice",
  "brown rice": "rice",
  "baby spinach": "spinach",
  "bay leaf": "bay leaf",
  "garlic clove": "garlic",
  "egg yolk": "egg",
  "egg white": "egg",
  "free range egg": "egg",
  "new potato": "potato",
  "baby new potato": "potato",
  "sweet potato": "sweet potato",
  "lemon juice": "lemon",
  "lime juice": "lime",
  "lemon zest": "lemon",
  "olive oil": "olive oil",
  "vegetable oil": "oil",
  "sunflower oil": "oil",
  "canola oil": "oil",
  "rapeseed oil": "oil",
};
/** Assumed available in every kitchen; ignored for pantry match scores. */
const staples = new Set([
  "salt",
  "black pepper",
  "water",
  "oil",
  "olive oil",
  "sugar",
  "salt and pepper",
  "ice",
]);
function singular(word: string) {
  if (word.length <= 3) return word;
  if (/(tomato|potato)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (/(ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("leaves")) return word.slice(0, -6) + "leaf";
  if (word.endsWith("s") && !word.endsWith("ss") && !word.endsWith("us"))
    return word.slice(0, -1);
  return word;
}
export function canonicalFood(name: string): string {
  const words = normalize(name)
    .split(" ")
    .filter((w) => w && !descriptors.has(w) && !/^\d+$/.test(w))
    .map(singular);
  // Herb leaves are the herb ("basil leaves" -> "basil"); bay/lime leaves stay.
  if (
    words.length > 1 &&
    words[words.length - 1] === "leaf" &&
    !["bay", "lime", "curry", "banana"].includes(words[words.length - 2])
  )
    words.pop();
  const joined = words.join(" ");
  if (synonyms[joined]) return synonyms[joined];
  // Try the longest known tail, e.g. "spicy italian sausage" -> "sausage" keeps meaning.
  for (let start = 1; start < words.length; start++) {
    const tail = words.slice(start).join(" ");
    if (synonyms[tail]) return synonyms[tail];
  }
  return joined;
}
export const isStaple = (name: string) => staples.has(canonicalFood(name));

/**
 * Compares two canonical names. A single word also matches a longer name that
 * ends in it ("cheddar" and "mature cheddar"), but "chicken" never covers
 * "chicken stock".
 */
export function canonicalMatch(a: string, b: string) {
  if (!a || !b) return false;
  return (
    a === b ||
    (!a.includes(" ") && b.endsWith(" " + a)) ||
    (!b.includes(" ") && a.endsWith(" " + b))
  );
}
/** True when a pantry food satisfies a recipe ingredient name. */
export const foodMatches = (pantryName: string, ingredientName: string) =>
  canonicalMatch(canonicalFood(pantryName), canonicalFood(ingredientName));

/** How many canonical recipe foods the (canonical) pantry covers. */
export function countCovered(foods: string[], pantry: string[]) {
  let have = 0;
  for (const food of foods)
    if (pantry.some((p) => canonicalMatch(p, food))) have++;
  return have;
}
export function pantryCoverage(
  ingredientNames: string[],
  pantryNames: string[],
) {
  const needed = [
    ...new Set(
      ingredientNames.filter((n) => !isStaple(n)).map((n) => canonicalFood(n)),
    ),
  ].filter(Boolean);
  const pantry = pantryNames.map(canonicalFood);
  const have = needed.filter((n) => pantry.some((p) => canonicalMatch(p, n)));
  return {
    have: have.length,
    total: needed.length,
    missing: needed.filter((n) => !have.includes(n)),
    score: needed.length ? Math.round((have.length / needed.length) * 100) : 0,
  };
}
