import { z } from "zod";

const num = z.coerce
  .number()
  .finite()
  .nonnegative()
  .optional()
  .catch(undefined);
const product = z.object({
  code: z.string().regex(/^\d{8,14}$/),
  product_name: z.string().trim().min(1),
  brands: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((b) =>
      (Array.isArray(b) ? b : b ? [b] : [])
        .map((x) => x.replace(/^[a-z]{2}:/, "").trim())
        .filter(
          (x, i, all) =>
            x &&
            all.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i,
        )
        .slice(0, 2)
        .join(", "),
    ),
  image_front_small_url: z.string().url().optional().catch(undefined),
  quantity: z
    .string()
    .optional()
    .catch(undefined)
    .transform((q) => (q ?? "").replace(/(\d)\.0\b/g, "$1").trim()),
  serving_quantity: num,
  countries_tags: z.array(z.string()).optional().catch(undefined),
  nutriments: z
    .object({
      "energy-kcal_100g": num,
      proteins_100g: num,
      carbohydrates_100g: num,
      fat_100g: num,
    })
    .optional()
    .catch(undefined),
});
export type SearchProduct = z.infer<typeof product>;
export const productCountries = [
  ["WORLD", "Worldwide"],
  ["AT", "Austria"],
  ["DE", "Germany"],
  ["CH", "Switzerland"],
  ["GB", "United Kingdom"],
  ["US", "United States"],
  ["FR", "France"],
  ["IT", "Italy"],
  ["ES", "Spain"],
  ["NL", "Netherlands"],
  ["BE", "Belgium"],
  ["PL", "Poland"],
  ["CA", "Canada"],
  ["AU", "Australia"],
] as const;
const countryTags: Record<string, string> = {
  AT: "en:austria",
  DE: "en:germany",
  CH: "en:switzerland",
  GB: "en:united-kingdom",
  US: "en:united-states",
  FR: "en:france",
  IT: "en:italy",
  ES: "en:spain",
  NL: "en:netherlands",
  BE: "en:belgium",
  PL: "en:poland",
  CA: "en:canada",
  AU: "en:australia",
};
const cache = new Map<string, { at: number; products: SearchProduct[] }>();
const calls: number[] = [];

// Callers search on submit or after a pause in typing, never per keystroke.
export async function searchProducts(
  query: string,
  country: string,
  signal?: AbortSignal,
) {
  const term = query.trim().slice(0, 120);
  if (term.length < 2) return [];
  const region = productCountries.some(([code]) => code === country)
    ? country
    : "WORLD";
  const key = `${region}:${term.toLocaleLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 15 * 60_000) return hit.products;
  while (calls.length && calls[0] < Date.now() - 60_000) calls.shift();
  if (calls.length >= 8)
    throw new Error("Please wait a minute before searching again.");
  calls.push(Date.now());
  // search-a-licious, the current Open Food Facts search service. The old
  // cgi/search.pl endpoint is overloaded and mostly answers 503.
  const params = new URLSearchParams({
    q: term,
    page_size: "40",
    sort_by: "-unique_scans_n",
    fields:
      "code,product_name,brands,image_front_small_url,quantity,serving_quantity,countries_tags,nutriments",
  });
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, 20_000);
  try {
    const response = await fetch(
      `https://search.openfoodfacts.org/search?${params}`,
      { signal: controller.signal },
    );
    if (!response.ok)
      throw new Error(
        "Product search is unavailable right now. Please try again.",
      );
    const data = await response.json();
    if (!Array.isArray(data.hits))
      throw new Error("We couldn’t read these results. Please try again.");
    const unique = new Map<string, SearchProduct>();
    for (const raw of data.hits) {
      const parsed = product.safeParse(raw);
      if (parsed.success && !unique.has(parsed.data.code))
        unique.set(parsed.data.code, parsed.data);
    }
    // Products sold in the chosen country first, then complete nutrition first.
    const tag = countryTags[region];
    const score = (p: SearchProduct) =>
      (tag && p.countries_tags?.includes(tag) ? 4 : 0) +
      (p.nutriments?.["energy-kcal_100g"] !== undefined ? 1 : 0) +
      (p.image_front_small_url ? 1 : 0);
    const products = [...unique.values()]
      .map((p, i) => ({ p, i }))
      .sort((a, b) => score(b.p) - score(a.p) || a.i - b.i)
      .map(({ p }) => p);
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { at: Date.now(), products });
    return products;
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.name === "AbortError")
    ) {
      throw new Error(
        "Product search could not connect. Check your connection and try again.",
        { cause: error },
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}
