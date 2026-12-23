import type { SearchProduct } from "@/services/products/search";

/**
 * Everyday foods without a barcode, available offline. Typical values per
 * 100 g as eaten, rounded from public food composition tables, with a usual
 * portion in grams: [name, kcal, protein, carbs, fat, portion].
 */
const basics: [string, number, number, number, number, number][] = [
  ["Banana", 89, 1.1, 22.8, 0.3, 118],
  ["Apple", 52, 0.3, 13.8, 0.2, 182],
  ["Orange", 47, 0.9, 11.8, 0.1, 131],
  ["Mango", 60, 0.8, 15, 0.4, 200],
  ["Pineapple", 50, 0.5, 13.1, 0.1, 165],
  ["Kiwi", 61, 1.1, 14.7, 0.5, 75],
  ["Avocado", 160, 2, 8.5, 14.7, 150],
  ["Pear", 57, 0.4, 15.2, 0.1, 178],
  ["Peach", 39, 0.9, 9.5, 0.3, 150],
  ["Papaya", 43, 0.5, 10.8, 0.3, 145],
  ["Strawberries", 32, 0.7, 7.7, 0.3, 150],
  ["Grapes", 69, 0.7, 18.1, 0.2, 150],
  ["Watermelon", 30, 0.6, 7.6, 0.2, 280],
  ["Eggs", 143, 12.6, 0.7, 9.5, 50],
  ["Milk", 61, 3.2, 4.8, 3.3, 250],
  ["Yogurt", 61, 3.5, 4.7, 3.3, 150],
  ["Greek yogurt", 97, 9, 4, 5, 170],
  ["Cheese", 403, 22.9, 3.1, 33.3, 30],
  ["Feta", 265, 14.2, 3.9, 21.5, 40],
  ["Butter", 717, 0.9, 0.1, 81.1, 10],
  ["Bread", 265, 9, 49, 3.2, 40],
  ["Oats", 379, 13.2, 67.7, 6.5, 50],
  ["Cooked rice", 130, 2.7, 28.2, 0.3, 180],
  ["Cooked pasta", 158, 5.8, 30.9, 0.9, 180],
  ["Potato", 87, 1.9, 20.1, 0.1, 170],
  ["Sweet potato", 86, 1.6, 20.1, 0.1, 130],
  ["Chicken breast", 165, 31, 0, 3.6, 150],
  ["Beef", 250, 26, 0, 15, 150],
  ["Pork", 242, 27, 0, 14, 150],
  ["Salmon", 206, 22, 0, 12.4, 150],
  ["Tuna", 116, 25.5, 0, 0.8, 100],
  ["Shrimp", 99, 24, 0.2, 0.3, 100],
  ["Firm tofu", 144, 17.3, 2.8, 8.7, 100],
  ["Cooked chickpeas", 164, 8.9, 27.4, 2.6, 150],
  ["Cooked white beans", 139, 9.7, 25.1, 0.4, 150],
  ["Lentils", 116, 9, 20.1, 0.4, 150],
  ["Broccoli", 35, 2.4, 7.2, 0.4, 150],
  ["Carrot", 41, 0.9, 9.6, 0.2, 60],
  ["Cucumber", 15, 0.7, 3.6, 0.1, 150],
  ["Tomato", 18, 0.9, 3.9, 0.2, 120],
  ["Baby spinach", 23, 2.9, 3.6, 0.4, 40],
  ["Onion", 40, 1.1, 9.3, 0.1, 110],
  ["Mushrooms", 22, 3.1, 3.3, 0.3, 100],
  ["Corn", 96, 3.4, 21, 1.5, 100],
  ["Sweet peppers", 31, 1, 6, 0.3, 120],
  ["Honey", 304, 0.3, 82.4, 0, 20],
  ["Olive oil", 884, 0, 0, 100, 14],
  ["Almonds", 579, 21.2, 21.6, 49.9, 30],
  ["Peanut butter", 598, 22.2, 22.3, 51.4, 30],
  ["Dark chocolate", 598, 7.8, 45.9, 42.6, 25],
  ["Coffee", 1, 0.1, 0, 0, 240],
];

export const basicFoodNames = basics.map(([name]) => name);

/** Basic foods whose English or translated name contains the search text. */
export function searchBasicFoods(
  query: string,
  t: (text: string) => string,
  normalize: (text: string) => string,
): SearchProduct[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  return basics
    .filter(
      ([name]) => normalize(name).includes(q) || normalize(t(name)).includes(q),
    )
    .slice(0, 6)
    .map(([name, kcal, protein, carbs, fat, portion]) => ({
      code: "basic:" + name,
      product_name: t(name),
      brands: t("Estimate"),
      quantity: "",
      serving_quantity: portion,
      nutriments: {
        "energy-kcal_100g": kcal,
        proteins_100g: protein,
        carbohydrates_100g: carbs,
        fat_100g: fat,
      },
    }));
}
