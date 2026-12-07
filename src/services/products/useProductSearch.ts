import { useEffect, useState } from "react";
import { searchProducts, type SearchProduct } from "./search";

type Result = { key: string; products: SearchProduct[]; error: string };

/**
 * Searches packaged foods once typing pauses (700 ms), so a word becomes one
 * request instead of one per keystroke. Only products with calories are kept.
 */
export function useProductSearch(query: string, country: string) {
  const term = query.trim();
  const key = `${country}:${term.toLowerCase()}`;
  const [result, setResult] = useState<Result>({ key: "", products: [], error: "" });
  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchProducts(term, country, controller.signal)
        .then((list) =>
          setResult({
            key,
            error: "",
            products: list.filter(
              (p) => p.nutriments?.["energy-kcal_100g"] !== undefined,
            ),
          }),
        )
        .catch((e: unknown) => {
          if (controller.signal.aborted) return;
          setResult({
            key,
            products: [],
            error: e instanceof Error ? e.message : "Please try again.",
          });
        });
    }, 700);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, country, key]);
  const active = term.length >= 2;
  const current = active && result.key === key;
  return {
    products: current ? result.products : [],
    searching: active && !current,
    searchError: current ? result.error : "",
  };
}
