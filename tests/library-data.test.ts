import { expect, it } from "vitest";
import { libraryFoods, libraryIndex, libraryMethods } from "@/data/recipeLibrary";

// The app ships these generated files instead of analysing 790 recipes on the
// device. `npm run build:library` rewrites them.
it("ships an up-to-date recipe index", async () => {
  await expect(JSON.stringify(libraryIndex())).toMatchFileSnapshot("../src/data/libraryIndex.json");
});
it("ships up-to-date recipe methods", async () => {
  await expect(JSON.stringify(libraryMethods())).toMatchFileSnapshot("../src/data/libraryMethods.json");
});
it("ships an up-to-date food vocabulary", async () => {
  await expect(JSON.stringify(libraryFoods())).toMatchFileSnapshot("../src/data/libraryFoods.json");
});
