/**
 * Offline nutrition estimate for community recipes that come without
 * nutrition data. Ingredient names are matched to typical values per 100 g
 * (rounded from common food composition tables) and free-text measures such
 * as "2 tbsp", "1 small onion" or "800g" are converted to grams. The result is
 * an estimate and is labelled as one in the app.
 */

type Food = {
  /** Words or phrases matched against the ingredient name. Longest match wins. */
  k: string[];
  kcal: number;
  p: number;
  c: number;
  f: number;
  /** Grams for one piece without a unit, e.g. one egg. */
  piece?: number;
  /** Grams per ml, for cups and spoons. */
  d?: number;
};

const F = (
  k: string[],
  kcal: number,
  p: number,
  c: number,
  f: number,
  piece?: number,
  d?: number,
): Food => ({ k, kcal, p, c, f, piece, d });

// prettier-ignore
const foods: Food[] = [
  // Negligible: seasonings, water, herbs in small amounts
  F(["salt", "water", "ice", "baking powder", "bicarbonate", "baking soda", "yeast", "gelatine", "gelatin", "food colouring", "food coloring"], 0, 0, 0, 0, 5),
  F(["pepper", "black pepper", "white pepper", "cayenne", "paprika", "cumin", "coriander seed", "turmeric", "cinnamon", "nutmeg", "allspice", "cloves", "cardamom", "cardomom", "garam masala", "curry powder", "chilli powder", "chili powder", "chilli flakes", "red pepper flakes", "oregano", "thyme", "rosemary", "sage", "bay leaf", "bay leaves", "star anise", "saffron", "fennel seeds", "caraway", "mustard seeds", "cumin seeds", "five spice", "seasoning", "spice", "peppercorns", "cajun", "jerk", "fenugreek", "bouquet garni", "almond essence", "vanilla extract", "almond extract", "vanilla", "orange blossom water", "rose water", "dried mint", "dried oregano", "marjoram", "celery salt", "onion salt", "garlic powder", "ground ginger"], 300, 12, 50, 10, 2, 0.5),
  F(["parsley", "coriander", "cilantro", "basil", "mint", "dill", "chives", "rocket", "arugula", "watercress", "lemongrass", "curry leaves", "tarragon"], 30, 3, 5, 0.5, 5, 0.2),
  // Fats and oils
  F(["oil", "olive oil", "vegetable oil", "sunflower oil", "rapeseed oil", "canola oil", "sesame seed oil", "sesame oil", "peanut oil", "ground nut oil", "groundnut oil", "coconut oil"], 884, 0, 0, 100, 15, 0.92),
  F(["butter", "unsalted butter", "salted butter", "melted butter", "ghee"], 717, 1, 0, 81, 15, 0.96),
  F(["lard", "suet", "shortening", "dripping", "goose fat", "duck fat"], 900, 0, 0, 100, 15, 0.92),
  F(["margarine"], 717, 0, 1, 80, 15, 0.96),
  F(["mayonnaise"], 680, 1, 1, 75, 15, 0.95),
  // Dairy
  F(["milk", "whole milk"], 64, 3.3, 4.8, 3.6, 240, 1.03),
  F(["skimmed milk", "skim milk"], 35, 3.4, 5, 0.2, 240, 1.03),
  F(["condensed milk"], 321, 8, 54, 9, 400, 1.3),
  F(["evaporated milk"], 134, 7, 10, 7.5, 400, 1.06),
  F(["cream", "single cream", "light cream"], 195, 2.7, 4, 19, 15, 1),
  F(["double cream", "heavy cream", "whipping cream", "thickened cream"], 400, 2, 3, 42, 15, 1),
  F(["sour cream", "creme fraiche", "crème fraîche"], 220, 2.5, 3.5, 21, 15, 1),
  F(["yogurt", "yoghurt", "natural yoghurt", "natural yogurt"], 65, 4, 5, 3, 150, 1.04),
  F(["greek yogurt", "greek yoghurt"], 115, 6.5, 4, 8.5, 150, 1.04),
  F(["cheese", "cheddar", "cheddar cheese", "gruyère", "gruyere", "emmental", "monterey jack", "red leicester"], 400, 25, 1.3, 33, 30, 0.45),
  F(["parmesan", "parmesan cheese", "parmigiano", "pecorino", "grana padano"], 420, 36, 3, 29, 20, 0.4),
  F(["mozzarella"], 280, 22, 2, 21, 125, 0.45),
  F(["feta", "brie", "camembert", "queso fresco", "fromage frais", "goats cheese", "goat cheese", "halloumi", "paneer"], 280, 16, 2, 23, 100, 0.5),
  F(["cream cheese", "mascarpone"], 340, 6, 4, 34, 30, 1),
  F(["ricotta"], 174, 11, 3, 13, 30, 1),
  F(["ice cream", "custard"], 180, 3.5, 22, 9, 100, 0.9),
  // Eggs
  F(["egg", "eggs", "free-range egg", "free range egg"], 143, 12.6, 0.7, 9.5, 50, 1),
  F(["egg yolk", "egg yolks"], 322, 16, 3.6, 27, 17, 1),
  F(["egg white", "egg whites"], 52, 11, 0.7, 0.2, 33, 1),
  // Grains, flour, pasta, bread
  F(["flour", "plain flour", "all purpose flour", "all-purpose flour", "self-raising flour", "self raising flour", "strong white bread flour", "bread flour", "wholemeal flour", "rice flour", "corn flour", "cornflour", "cornstarch", "starch", "semolina", "cornmeal", "polenta", "tapioca"], 364, 10, 76, 1, 100, 0.53),
  F(["oats", "porridge oats", "rolled oats"], 389, 13, 66, 7, 40, 0.4),
  F(["rice", "basmati rice", "jasmine rice", "long grain rice", "arborio", "paella rice", "sushi rice", "risotto rice", "brown rice", "wild rice"], 360, 7, 79, 0.7, 75, 0.8),
  F(["pasta", "spaghetti", "penne", "macaroni", "linguine", "fettuccine", "tagliatelle", "fusilli", "rigatoni", "farfalle", "lasagne sheets", "lasagna sheets", "orzo", "noodles", "egg noodles", "rice noodles", "udon", "vermicelli"], 355, 12, 72, 1.5, 80, 0.5),
  F(["couscous", "bulgur", "quinoa", "grits", "buckwheat", "freekeh", "farine"], 360, 13, 72, 2, 75, 0.75),
  F(["bread", "crusty bread", "baguette", "ciabatta", "pita bread", "pitta", "naan", "tortilla", "tortillas", "wraps", "bun", "buns", "roll", "rolls", "breadcrumbs", "panko"], 265, 9, 49, 3.2, 40, 0.3),
  F(["puff pastry", "shortcrust pastry", "pastry"], 520, 6.5, 45, 35, 320),
  F(["filo pastry", "phyllo dough", "filo", "phyllo"], 300, 7, 60, 3, 20),
  F(["digestive biscuits", "biscuits", "crackers", "cookies"], 480, 7, 65, 21, 15),
  // Sugars and sweet
  F(["sugar", "caster sugar", "granulated sugar", "brown sugar", "icing sugar", "powdered sugar", "muscovado sugar", "demerara sugar", "golden caster sugar", "dark brown soft sugar", "light brown soft sugar", "palm sugar", "vanilla sugar"], 400, 0, 100, 0, 4, 0.85),
  F(["honey", "clear honey", "golden syrup", "maple syrup", "black treacle", "molasses", "syrup", "agave"], 304, 0.3, 82, 0, 21, 1.4),
  F(["jam", "raspberry jam", "apricot jam", "marmalade"], 250, 0.4, 62, 0.1, 20, 1.3),
  F(["chocolate", "dark chocolate", "milk chocolate", "chocolate chips", "white chocolate"], 546, 5, 60, 31, 25, 0.6),
  F(["cocoa", "cocoa powder"], 228, 20, 58, 14, 10, 0.4),
  F(["dulce de leche", "caramel"], 315, 7, 55, 7.5, 20, 1.3),
  // Meat and fish (raw)
  F(["chicken", "chicken breast", "chicken breasts", "chicken fillet"], 120, 23, 0, 2.6, 170),
  F(["chicken thighs", "chicken thigh", "chicken legs", "chicken drumsticks", "chicken wings", "whole chicken"], 180, 19, 0, 11, 120),
  F(["beef", "oxtail", "sirloin steak", "steak", "beef fillet", "rump steak", "braising steak", "stewing beef", "beef brisket", "brisket", "chuck", "silverside", "veal"], 190, 26, 0, 9, 200),
  F(["ground beef", "minced beef", "beef mince", "mince", "lamb mince", "minced lamb", "ground lamb"], 250, 17, 0, 20, 125),
  F(["pork", "pork shoulder", "pork belly", "pork chops", "pork loin", "pork tenderloin", "ground pork", "minced pork"], 240, 17, 0, 19, 150),
  F(["lamb", "lamb leg", "lamb shoulder", "lamb loin chops", "lamb chops", "mutton", "goat"], 280, 17, 0, 23, 150),
  F(["bacon", "pancetta", "lardons", "streaky bacon"], 420, 13, 1, 40, 25),
  F(["ham", "prosciutto", "parma ham"], 160, 20, 1.5, 8, 30),
  F(["sausage", "sausages", "chorizo", "kielbasa", "morcilla", "black pudding", "salami", "pepperoni", "merguez"], 330, 14, 3, 29, 60),
  F(["duck", "duck breast", "duck legs"], 340, 16, 0, 28, 200),
  F(["turkey", "turkey breast"], 115, 24, 0, 2, 150),
  F(["liver", "chicken livers", "kidneys"], 130, 20, 3, 4, 100),
  F(["corned beef"], 250, 18, 0.5, 19, 100),
  F(["salmon", "salmon fillet", "trout", "mackerel", "sardines", "herring"], 200, 20, 0, 13, 140),
  F(["white fish", "cod", "haddock", "smoked haddock", "hake", "pollock", "sea bass", "sea bream", "tilapia", "plaice", "sole", "monkfish", "fish fillet", "salt cod", "halibut", "red snapper", "snapper"], 85, 19, 0, 0.8, 140),
  F(["tuna"], 130, 28, 0, 1, 140),
  F(["prawns", "shrimp", "king prawns", "tiger prawns", "raw king prawns", "raw tiger prawns", "langoustine", "crab", "lobster", "scallops"], 90, 19, 0.5, 1, 15),
  F(["squid", "calamari", "octopus", "clams", "mussels", "cockles", "oysters"], 85, 15, 3, 1.2, 15),
  F(["anchovy", "anchovies", "anchovy fillet"], 210, 29, 0, 10, 4),
  // Plant protein and pulses (cooked or canned unless dried)
  F(["chickpeas", "kidney beans", "black beans", "cannellini beans", "butter beans", "white beans", "haricot beans", "borlotti beans", "pinto beans", "beans", "broad beans", "baked beans"], 120, 7.5, 18, 1, 400),
  F(["lentils", "red lentils", "brown lentils", "green lentils", "split peas"], 116, 9, 20, 0.4, 100),
  F(["dried white beans", "dried beans", "dried chickpeas", "dried lentils"], 340, 22, 60, 1.5, 100, 0.8),
  F(["tofu", "tempeh"], 120, 13, 2, 7, 200),
  // Nuts and seeds
  F(["almonds", "ground almonds", "flaked almonds", "walnuts", "pecan nuts", "pecans", "hazelnuts", "cashew nuts", "cashews", "pistachio", "pistachios", "pine nuts", "peanuts", "roasted peanut", "macadamia", "brazil nuts", "mixed nuts", "nuts"], 600, 20, 16, 52, 30, 0.55),
  F(["peanut butter", "tahini", "almond butter"], 590, 24, 20, 50, 16, 1.05),
  F(["sesame seed", "sesame seeds", "sunflower seeds", "pumpkin seeds", "chia seeds", "linseed", "flaxseed", "poppy seeds"], 570, 20, 20, 48, 10, 0.6),
  F(["coconut", "desiccated coconut", "coconut flakes", "shredded coconut"], 660, 7, 24, 64, 20, 0.35),
  F(["coconut milk"], 197, 2, 3, 20, 400, 1),
  F(["coconut cream"], 330, 3.6, 6.7, 34, 160, 1),
  // Vegetables
  F(["onion", "onions", "red onion", "red onions", "white onion", "brown onion", "yellow onion", "shallots", "shallot", "challots", "spring onions", "spring onion", "scallions", "green onions", "leek", "leeks", "chopped onion"], 40, 1.1, 9, 0.1, 150),
  F(["garlic", "garlic clove", "garlic cloves", "minced garlic"], 149, 6.4, 33, 0.5, 5),
  F(["ginger", "ginger paste", "galangal", "fresh ginger"], 80, 1.8, 18, 0.8, 15),
  F(["potatoes", "potato", "new potatoes", "small potatoes", "floury potatoes", "russet potato", "red potatoes", "maris piper", "king edward"], 77, 2, 17, 0.1, 170),
  F(["sweet potatoes", "sweet potato", "yam", "cassava", "breadfruit"], 86, 1.6, 20, 0.1, 200),
  F(["carrots", "carrot", "parsnips", "parsnip", "swede", "turnips", "turnip", "celeriac", "beetroot", "radish", "radishes"], 40, 1, 9, 0.2, 80),
  F(["tomato", "tomatoes", "cherry tomatoes", "plum tomatoes", "vine tomatoes"], 18, 0.9, 3.9, 0.2, 120),
  F(["chopped tomatoes", "tinned tomatos", "tinned tomatoes", "canned tomatoes", "diced tomatoes", "passata", "tomato sauce"], 25, 1.2, 4.5, 0.2, 400, 1.03),
  F(["tomato puree", "tomato paste", "red pepper paste"], 82, 4.3, 19, 0.5, 15, 1.1),
  F(["tomato ketchup", "ketchup", "bbq sauce", "barbecue sauce", "sweet chilli sauce", "hoisin sauce", "chutney"], 110, 1.2, 26, 0.2, 15, 1.15),
  F(["red pepper", "green pepper", "yellow pepper", "bell pepper", "peppers", "capsicum", "red peppers"], 30, 1, 6, 0.3, 160),
  F(["chilli", "chillies", "red chilli", "green chilli", "scotch bonnet", "jalapeno", "jalapeño", "birds-eye chillies", "bird's eye chilli"], 40, 2, 9, 0.4, 10),
  F(["mushrooms", "mushroom", "shiitake mushrooms", "chestnut mushrooms", "button mushrooms", "porcini"], 22, 3, 3.3, 0.3, 18),
  F(["spinach", "kale", "lettuce", "cabbage", "white cabbage", "red cabbage", "savoy cabbage", "pak choi", "bok choy", "chard", "watercress", "sauerkraut", "salad leaves"], 25, 2, 4, 0.3, 500),
  F(["broccoli", "cauliflower", "brussels sprouts", "asparagus", "green beans", "runner beans", "mangetout", "sugar snap peas", "celery", "fennel", "fennel bulb", "cucumber", "courgettes", "courgette", "zucchini", "aubergine", "aubergines", "eggplant", "egg plants", "bean sprouts", "okra", "artichoke"], 25, 2, 4.5, 0.3, 250),
  F(["peas", "frozen peas", "sweetcorn", "corn", "corn on the cob", "edamame"], 85, 5, 15, 1, 150),
  F(["pumpkin", "butternut squash", "squash"], 40, 1, 10, 0.1, 1000),
  F(["avocado", "avocados"], 160, 2, 9, 15, 150),
  F(["olives", "black olives", "green olives", "kalamata olives"], 145, 1, 4, 15, 4),
  F(["capers", "dill pickles", "pickles", "gherkins"], 20, 1, 3, 0.4, 10),
  F(["pumpkin puree"], 35, 1, 8, 0.3, 425, 1),
  // Fruit
  F(["lemon", "lemons", "lime", "limes"], 29, 1.1, 9, 0.3, 60),
  F(["lemon juice", "lime juice", "juice of", "juice"], 22, 0.4, 7, 0.2, 30, 1),
  F(["orange juice", "apple juice", "pineapple juice"], 45, 0.7, 10, 0.2, 240, 1.04),
  F(["lemon zest", "orange zest", "lime zest", "zest"], 50, 1.5, 16, 0.3, 2, 0.4),
  F(["orange", "oranges", "clementine", "mandarin"], 47, 0.9, 12, 0.1, 130),
  F(["apple", "apples", "braeburn apples", "bramley apples", "pear", "pears"], 52, 0.3, 14, 0.2, 180),
  F(["banana", "bananas", "plantain"], 89, 1.1, 23, 0.3, 120),
  F(["strawberries", "raspberries", "blackberries", "blueberries", "berries", "cherries", "cranberries", "redcurrants"], 45, 0.9, 11, 0.4, 10, 0.6),
  F(["mango", "pineapple", "peach", "peaches", "nectarines", "plums", "apricot", "apricots", "figs", "papaya", "melon", "kiwi", "grapes", "rhubarb"], 55, 0.8, 13, 0.3, 150),
  F(["raisins", "sultanas", "currants", "dried fruit", "dried apricots", "prunes", "dates", "dried cranberries", "mixed peel", "candied peel"], 290, 2.5, 72, 0.5, 8, 0.65),
  // Sauces, stocks, condiments, drinks
  F(["stock", "chicken stock", "beef stock", "vegetable stock", "fish stock", "broth", "bouillon"], 6, 0.8, 0.4, 0.2, 500, 1),
  F(["stock cube", "chicken stock cube", "vegetable stock cube", "beef stock cube"], 250, 10, 25, 12, 10),
  F(["soy sauce", "light soy sauce", "dark soy sauce", "tamari", "fish sauce", "oyster sauce", "worcestershire sauce", "hotsauce", "hot sauce", "tabasco"], 60, 6, 8, 0.3, 15, 1.15),
  F(["vinegar", "red wine vinegar", "white wine vinegar", "rice vinegar", "balsamic vinegar", "apple cider vinegar", "cider vinegar", "sherry vinegar", "white vinegar", "malt vinegar"], 20, 0, 1, 0, 15, 1.01),
  F(["mustard", "dijon mustard", "english mustard", "wholegrain mustard"], 66, 4, 6, 4, 15, 1.05),
  F(["curry paste", "thai red curry paste", "thai green curry paste", "harissa", "harissa spice", "tamarind paste", "miso", "gochujang", "pesto"], 120, 3, 12, 6, 15, 1.1),
  F(["wine", "white wine", "red wine", "dry white wine", "dry sherry", "sherry", "rice wine", "mirin", "sake", "cider", "port"], 85, 0.1, 3, 0, 150, 1),
  F(["beer", "ale", "stout", "lager"], 43, 0.5, 3.6, 0, 330, 1),
  F(["brandy", "rum", "whisky", "whiskey", "vodka", "cognac", "kirsch", "amaretto", "liqueur", "grand marnier", "tequila", "bourbon"], 230, 0, 0, 0, 30, 0.95),
];

/** Lower-case, unaccented, single-spaced. */
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const keyed = foods
  .flatMap((food) => food.k.map((k) => ({ key: clean(k), food })))
  .sort((a, b) => b.key.length - a.key.length);

export function findFood(name: string) {
  const n = " " + clean(name) + " ";
  // Plural and singular forms: "tomatoes" also matches "tomato ".
  for (const { key, food } of keyed)
    if (n.includes(" " + key + " ") || n.includes(" " + key + "s ") || n.includes(" " + key + "es "))
      return food;
  return null;
}

const fractions: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };

/** Reads the leading amount: "1 1/2", "½", "2-3" (average), "1.5". */
export function parseAmount(text: string): { value: number; rest: string } | null {
  const s = text.trim().replace(/[½¼¾⅓⅔⅛]/g, (m) => ` ${fractions[m]} `).replace(/\s+/g, " ").trim();
  const m = s.match(/^(\d+(?:[.,]\d+)?)(?:\s+(\d+)\/(\d+)|\s*\/\s*(\d+)|\s+(0\.\d+))?(?:\s*(?:-|to|–)\s*(\d+(?:[.,]\d+)?))?/);
  if (!m) return null;
  let value = Number(m[1].replace(",", "."));
  if (m[2]) value += Number(m[2]) / Number(m[3]);
  else if (m[4]) value = value / Number(m[4]);
  else if (m[5]) value += Number(m[5]);
  if (m[6]) value = (value + Number(m[6].replace(",", "."))) / 2;
  return { value, rest: s.slice(m[0].length).trim() };
}

// Millilitres for volume units, grams for weight units.
const volume: [RegExp, number][] = [
  [/^(tsp|teaspoons?|tspn)\b/, 5],
  [/^(tbsp|tbs|tbls|tblsp|tablespoons?|tbl)\b/, 15],
  [/^(cups?)\b/, 240],
  [/^(ml|millilit(re|er)s?)\b/, 1],
  [/^(l|lit(re|er)s?)\b/, 1000],
  [/^(fl ?oz)\b/, 30],
  [/^(pints?)\b/, 568],
  [/^(dl)\b/, 100],
  [/^(cl)\b/, 10],
];
const weight: [RegExp, number][] = [
  [/^(g|grams?|gr)\b/, 1],
  [/^(kg|kilos?|kilograms?)\b/, 1000],
  [/^(oz|ounces?)\b/, 28.35],
  [/^(lbs?|pounds?)\b/, 453.6],
];
const portion: [RegExp, number][] = [
  [/^(pinch|dash|sprinkling|sprinkle)\b/, 0.4],
  [/^(handful|bunch|small bunch)\b/, 30],
  [/^(knob)\b/, 15],
  [/^(splash|drizzle)\b/, 10],
  [/^(cans?|tins?|tinned)\b/, 400],
  [/^(packets?|packs?|bags?)\b/, 250],
  [/^(slices?)\b/, 30],
  [/^(sprigs?|leaves|leaf)\b/, 1],
  [/^(sticks?)\b/, 113],
  [/^(cloves?)\b/, 5],
  [/^(stalks?)\b/, 40],
];
const size = (rest: string) =>
  /\b(small)\b/.test(rest) ? 0.7 : /\b(large|big)\b/.test(rest) ? 1.35 : 1;

/** Grams for an ingredient line, or 0 when it is "to taste" style. */
export function gramsFor(measure: string, name: string, food: Food | null) {
  const m = measure.toLowerCase().trim();
  if (!m) return food?.piece ?? 0;
  if (/(to taste|to serve|garnish|for serving|as required|optional|for dusting)/.test(m)) return 0;
  if (/for (frying|greasing|brushing)/.test(m))
    return food && food.f > 50 ? 15 : 0;
  const juice = m.match(/juice of\s*(\d+)?/);
  if (juice) return 30 * Number(juice[1] || 1);
  if (/zest/.test(m)) return 2;
  const amount = parseAmount(m);
  const value = amount?.value ?? 1;
  const rest = amount ? amount.rest : m;
  // Weights may be glued to the number: "800g", "2lb".
  for (const [re, g] of weight) if (re.test(rest)) return value * g;
  for (const [re, ml] of volume) if (re.test(rest)) return value * ml * (food?.d ?? 1);
  for (const [re, g] of portion) if (re.test(rest)) return value * g;
  // Embedded weights like "1 x 400g tin".
  const inner = rest.match(/(\d+(?:\.\d+)?)\s*(g|kg|ml)\b/);
  if (inner) return Number(inner[1]) * (inner[2] === "kg" ? 1000 : 1) * value;
  return value * (food?.piece ?? 50) * size(rest + " " + name.toLowerCase());
}

export type NutritionEstimate = {
  servings: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Share of ingredient lines that were recognised, 0 to 1. */
  coverage: number;
};

const perServingTarget = (category: string) =>
  /dessert|cake|baking/i.test(category) ? 380 : /side|starter|breakfast/i.test(category) ? 350 : 620;

/** Estimates nutrition per serving for a recipe given as free-text lines. */
export function estimateRecipe(
  ingredients: { name: string; measure: string }[],
  category = "",
  servings?: number,
): NutritionEstimate {
  let kcal = 0, protein = 0, carbs = 0, fat = 0, known = 0;
  for (const i of ingredients) {
    const food = findFood(i.name);
    if (food) known++;
    if (!food) continue;
    let g = Math.min(gramsFor(i.measure, i.name, food), 3000);
    // Deep-frying amounts: only about a tenth of the fat is absorbed.
    if (food.f > 80 && g > 250) g *= 0.1;
    kcal += (food.kcal * g) / 100;
    protein += (food.p * g) / 100;
    carbs += (food.c * g) / 100;
    fat += (food.f * g) / 100;
  }
  const n =
    servings ??
    Math.min(16, Math.max(2, Math.round(kcal / perServingTarget(category)) || 2));
  return {
    servings: n,
    kcal: Math.round(kcal / n),
    protein: Math.round(protein / n),
    carbs: Math.round(carbs / n),
    fat: Math.round(fat / n),
    coverage: ingredients.length ? known / ingredients.length : 0,
  };
}
