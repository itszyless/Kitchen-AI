import { beforeAll, expect, it } from "vitest";
import { translate } from "../src/i18n/translate";
import { dictionaryLanguages, loadDictionary } from "../src/i18n/dictionaries";
beforeAll(async () => {
  await Promise.all(dictionaryLanguages.map(loadDictionary));
});
it("preserves the brand and untranslated source text including line breaks", () => {
  expect(translate("COOK", "de")).toBe("COOK");
  expect(translate("\n", "de")).toBe("\n");
  expect(translate("An original recipe\nwith two lines.", "de")).toBe("An original recipe\nwith two lines.");
});
it("translates amounts and combined metadata without changing quantities", () => {
  expect(translate("750 g", "de")).toBe("750 g");
  expect(translate("2 piece", "de")).toBe("2 Stück");
  expect(translate("20 min · Vegetarian", "de")).toBe("20 min · Vegetarisch");
  expect(translate("STEP 2 OF 4", "de")).toBe("SCHRITT 2 VON 4");
});
it("covers core controls and allergy categories in German", () => {
  for (const label of ["Continue", "Show original", "Show translation", "Light", "Dark", "Milk", "Eggs", "Tree nuts", "Peanuts", "Shellfish", "Molluscs", "Mustard", "Celery", "Sulphites"]) {
    expect(translate(label, "de"), label).not.toBe(label);
    expect(translate(label, "en")).toBe(label);
  }
});
it("fills numbered templates in every shipped language", async () => {
  const { dictionaries } = await import("../src/i18n/dictionaries");
  for (const [code, dictionary] of Object.entries(dictionaries)) {
    const template = dictionary!["{0} servings"];
    if (!template) continue;
    expect(translate("4 servings", code as never), code).toBe(template.replace("{0}", "4"));
  }
  expect(translate("4 servings", "de")).toBe("4 Portionen");
  expect(translate("Step 3", "de")).toBe("Schritt 3");
});
it("ships the core controls in every language it lists", async () => {
  const { dictionaries } = await import("../src/i18n/dictionaries");
  const codes = Object.keys(dictionaries) as never[];
  expect(codes.length).toBeGreaterThan(10);
  for (const code of codes) {
    for (const label of ["Continue", "Start cooking", "Ingredients"])
      expect(translate(label, code), `${code}: ${label}`).not.toBe(label);
  }
});
it("never half-translates a sentence through a short template", () => {
  expect(translate("Gather your ingredients", "xx" as never)).toBe("Gather your ingredients");
  expect(translate("12 ingredients", "de")).toBe("12 Zutaten");
  expect(translate("Something ingredients", "de")).not.toMatch(/Zutaten$/);
});
it("gives every allergen its own name in every language", async () => {
  const { dictionaries } = await import("../src/i18n/dictionaries");
  const { allergens } = await import("../src/domain/types");
  for (const [code, dictionary] of Object.entries(dictionaries)) {
    const names = allergens.map((a) => dictionary![a]);
    expect(names.every(Boolean), code).toBe(true);
    expect(new Set(names).size, code).toBe(allergens.length);
  }
});
