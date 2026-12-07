import type { Allergen } from "./types";

/**
 * Ingredient-name heuristics for library recipes, which come without
 * verified allergen or diet metadata. Every rule is deliberately broad: a
 * false match hides a recipe, a missed match could show an unsuitable one.
 * These are browsing aids, not certifications.
 */
const re = (words: string) => new RegExp(`\\b(${words})`, "i");

export const allergenPatterns: Record<Allergen, RegExp> = {
  Milk: re(
    "milk|butter(?!nut| beans)|cream|cheese|yog(h)?urt|ghee|parmesan|parmigiano|mozzarella|cheddar|feta|ricotta|mascarpone|cr[eè]me fra[iî]che|buttermilk|custard|ice cream|condensed|evaporated|paneer|halloumi|gruy[eè]re|brie|camembert|stilton|gorgonzola|pecorino|emmental|gouda|lactose|whey|casein|quark|fromage|kefir|curd|double cream|single cream",
  ),
  Eggs: re(
    "eggs?\\b|egg yolk|egg white|mayonnaise|mayo\\b|meringue|aioli|brioche",
  ),
  Gluten: re(
    "flour|bread|breadcrumbs?|panko|pasta|spaghetti|linguine|fettuc+ine|penne|macaroni|lasagn|cannelloni|tagliatelle|ravioli|fusilli|rigatoni|farfalle|noodles?|wheat|barley|rye|spelt|couscous|bulgur|semolina|pastry|filo|phyllo|tortilla|soy sauce|beer|ale\\b|stout|malt|biscuits?|cake|digestive|pitta|pita|naan|baguette|ciabatta|croissant|crackers?|oats?\\b|oatmeal|seitan|udon|ramen|gnocchi|dumpling|sponge|wraps?\\b|bun\\b|buns\\b|roll\\b|rolls\\b|muffin|crumpet|pizza|puff|suet|sausage|stuffing|orzo|vermicelli|cous cous",
  ),
  Peanuts: re("peanut|groundnut|satay"),
  "Tree nuts": re(
    "almond|walnut|cashew|hazelnut|pistachio|pecan|macadamia|brazil nut|pine nut|praline|marzipan|frangipane|nutella|chestnut|amaretti|amaretto|nut\\b|nuts\\b",
  ),
  Soy: re("soy|soya|tofu|edamame|miso|tempeh|tamari|teriyaki|hoisin"),
  Fish: re(
    "fish|salmon|tuna|cod\\b|haddock|anchov|sardine|mackerel|trout|tilapia|herring|pollock|halibut|sea bass|bream|monkfish|kipper|worcestershire|bonito|dashi|caviar|roe\\b|pilchard|snapper|swordfish|plaice|sole\\b|hake|eel\\b|basa|whitebait|kedgeree",
  ),
  Shellfish: re(
    "prawn|shrimp|crab|lobster|crayfish|langoustine|scampi|shellfish",
  ),
  Molluscs: re(
    "mussel|oyster|squid|octopus|clam|scallop|calamari|cockle|whelk|snail|escargot",
  ),
  Sesame: re("sesame|tahini|hummus|houmous|halva|za'?atar"),
  Celery: re("celery|celeriac"),
  Mustard: re("mustard"),
  Lupin: re("lupin"),
  Sulphites: re(
    "wine|sherry|port\\b|vermouth|cider|vinegar|dried apricot|raisin|sultana|currant|prune|marsala|madeira",
  ),
};

const meat = re(
  "chicken|beef|steak|pork|bacon|ham\\b|lamb|mutton|goat|veal|venison|duck|turkey|goose|rabbit|sausage|chorizo|salami|pepperoni|prosciutto|pancetta|mince|meatballs?|liver|kidney|gelatin|gelatine|lard|suet|black pudding|oxtail|brisket|gammon|veal|pheasant|pigeon|partridge|quail|bone marrow|stock cube|chicken stock|beef stock|lamb stock|beef gravy|tripe|chops?\\b|ribs?\\b|bresaola|speck|guanciale|biltong|corned",
);
const porkOrAlcohol = re(
  "pork|bacon|ham\\b|gammon|lard|chorizo|salami|pepperoni|prosciutto|pancetta|guanciale|speck|gelatin|gelatine|wine|beer|ale\\b|stout|rum\\b|brandy|cognac|whisky|whiskey|vodka|gin\\b|sherry|port\\b|liqueur|kirsch|amaretto|marsala|madeira|cider|vermouth|bourbon|tequila|calvados|grand marnier|cointreau|baileys",
);
const honey = re("honey");
const highCarb = re(
  "pasta|spaghetti|rice|noodles?|bread|flour|potato|sugar|syrup|honey|tortilla|couscous|bulgur|oats|polenta|cornmeal|lentil|chickpea|beans?\\b|corn\\b|sweetcorn|quinoa|jam|pastry|banana|dates?\\b|raisin|semolina|gnocchi",
);
const grainsOrLegumes = re(
  "pasta|rice|noodles?|bread|flour|oats|couscous|bulgur|polenta|corn|quinoa|barley|lentil|chickpea|beans?\\b|peas?\\b|peanut|soy|tofu|sugar|syrup",
);
const alliums = re("onion|garlic|leek|shallot|chive|spring onion|scallion");
const roots = re(
  "potato|carrot|onion|garlic|beetroot|radish|turnip|parsnip|ginger|leek|shallot|yam|sweet potato|celeriac",
);
const fodmap = re(
  "onion|garlic|leek|shallot|wheat|flour|bread|pasta|beans?\\b|lentil|chickpea|milk|cream|yog(h)?urt|honey|apple|pear|mango|cauliflower|mushroom|asparagus|agave",
);
const sugary = re("sugar|syrup|honey|chocolate|caramel|jam|icing|condensed");
const protein = re(
  "chicken|beef|steak|pork|lamb|turkey|duck|fish|salmon|tuna|cod|prawn|shrimp|eggs?\\b|tofu|tempeh|lentil|chickpea|beans?\\b|halloumi|paneer|cottage cheese|greek yog|mince|venison|goat",
);

export type FoodFlags = {
  allergens: Allergen[];
  meat: boolean;
  seafood: boolean;
  dairy: boolean;
  egg: boolean;
  honey: boolean;
  gluten: boolean;
  porkOrAlcohol: boolean;
  highCarb: boolean;
  grainsOrLegumes: boolean;
  alliums: boolean;
  roots: boolean;
  fodmap: boolean;
  sugary: boolean;
  protein: boolean;
};

export function foodFlags(names: string[]): FoodFlags {
  const text = names.join(" | ");
  const has = (r: RegExp) => names.some((n) => r.test(n));
  const allergens = (Object.keys(allergenPatterns) as Allergen[]).filter((a) =>
    has(allergenPatterns[a]),
  );
  const seafood =
    allergens.includes("Fish") ||
    allergens.includes("Shellfish") ||
    allergens.includes("Molluscs");
  return {
    allergens,
    meat: has(meat),
    seafood,
    dairy: allergens.includes("Milk"),
    egg: allergens.includes("Eggs"),
    honey: has(honey),
    gluten: allergens.includes("Gluten"),
    porkOrAlcohol: has(porkOrAlcohol),
    highCarb: has(highCarb),
    grainsOrLegumes: has(grainsOrLegumes),
    alliums: has(alliums),
    roots: has(roots),
    fodmap: has(fodmap),
    sugary: has(sugary) || /dessert/i.test(text),
    protein: has(protein),
  };
}

export const isVegetarian = (f: FoodFlags) => !f.meat && !f.seafood;
export const isVegan = (f: FoodFlags) =>
  isVegetarian(f) && !f.dairy && !f.egg && !f.honey;

/**
 * Whether a recipe fits a food preference chosen in onboarding. Preferences
 * that describe a taste rather than a restriction (for example Mediterranean)
 * never hide recipes.
 */
export function fitsPreference(
  pref: string,
  f: FoodFlags,
  category = "",
): boolean {
  const veg = isVegetarian(f);
  switch (pref) {
    case "Vegetarian":
      return veg;
    case "Vegan":
    case "Plant-based":
    case "Raw vegan":
      return isVegan(f);
    case "Pescatarian":
      return !f.meat;
    case "Ovo-vegetarian":
      return veg && !f.dairy;
    case "Lacto-vegetarian":
      return veg && !f.egg;
    case "Jain":
      return veg && !f.egg && !f.roots;
    case "Buddhist vegetarian":
      return veg && !f.alliums;
    case "Gluten-free":
      return !f.gluten;
    case "Dairy-free":
    case "Lactose-free":
      return !f.dairy;
    case "Halal":
      return !f.porkOrAlcohol;
    case "Kosher":
      return (
        !f.porkOrAlcohol &&
        !f.allergens.includes("Shellfish") &&
        !f.allergens.includes("Molluscs") &&
        !(f.meat && f.dairy)
      );
    case "Keto":
    case "Low carb":
      return !f.highCarb && category !== "Dessert";
    case "Paleo":
      return !f.grainsOrLegumes && !f.dairy;
    case "Low FODMAP":
      return !f.fodmap;
    case "Low sugar":
      return !f.sugary && category !== "Dessert";
    case "High protein":
      return f.protein && category !== "Dessert";
    default:
      return true;
  }
}

const specialAllergies: Record<string, RegExp> = {
  "Red meat (alpha-gal)": re(
    "beef|steak|pork|bacon|ham\\b|lamb|mutton|goat|veal|venison|sausage|chorizo|salami|mince|gelatin|gelatine|lard|suet|oxtail|brisket|gammon",
  ),
  "Latex-associated foods": re("banana|avocado|kiwi|chestnut|papaya"),
  Pea: re("peas?\\b|pea shoots|split peas"),
  Corn: re("corn\\b|sweetcorn|cornflour|cornmeal|polenta|maize|tortilla"),
  Oat: re("oats?\\b|oatmeal|porridge"),
};

/** Matches a free-text or listed extra allergy against ingredient names. */
export function hasCustomAllergy(names: string[], allergy: string) {
  const special = specialAllergies[allergy];
  if (special) return names.some((n) => special.test(n));
  const word = allergy.toLowerCase().trim();
  if (!word) return false;
  const stem = word.endsWith("s") ? word.slice(0, -1) : word;
  return names.some((n) => n.toLowerCase().includes(stem));
}
