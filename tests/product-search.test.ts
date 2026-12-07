import { afterEach, describe, expect, it, vi } from "vitest";
import { searchProducts } from "../src/services/products/search";
afterEach(() => vi.unstubAllGlobals());
describe("product search", () => {
  it("does not query the provider for an empty or single-letter term", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect(await searchProducts("a", "AT")).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("searches Open Food Facts, validates rows, deduplicates, ranks the country first and caches", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        hits: [
          {
            code: "40084107",
            product_name: "Hazelnut spread",
            brands: ["xx:Ferrero", "xx:ferrero"],
            countries_tags: ["en:austria"],
            nutriments: { "energy-kcal_100g": 539, proteins_100g: "6.3" },
          },
          {
            code: "3017620422003",
            product_name: "Hazelnut spread",
            brands: "Brand",
          },
          {
            code: "3017620422003",
            product_name: "Hazelnut spread",
            brands: "Brand",
          },
          { code: "broken", product_name: "Bad record" },
          { code: "12345678", product_name: "" },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetcher);
    const result = await searchProducts("spread & cocoa", "AT");
    expect(result).toHaveLength(2);
    expect(result[0].code).toBe("40084107");
    expect(result[0].brands).toBe("Ferrero");
    expect(result[0].nutriments?.proteins_100g).toBe(6.3);
    const url = new URL(fetcher.mock.calls[0][0]);
    expect(url.hostname).toBe("search.openfoodfacts.org");
    expect(url.searchParams.get("q")).toBe("spread & cocoa");
    expect(await searchProducts("spread & cocoa", "AT")).toEqual(result);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("reports provider failure", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetcher);
    await expect(
      searchProducts("unavailable product", "invalid"),
    ).rejects.toThrow("unavailable");
  });
});
