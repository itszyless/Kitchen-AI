import { expect, it } from "vitest";
import { formatAmount, ingredientsInStep, scaleMeasure } from "../src/domain/cook-recipe";
import { stepTitle, stepSeconds, instructionSteps } from "../src/domain/library";

it("formats scaled amounts with kitchen fractions", () => {
  expect(formatAmount(1.5)).toBe("1½");
  expect(formatAmount(0.33)).toBe("⅓");
  expect(formatAmount(12.4)).toBe("12");
  expect(scaleMeasure("2 tbsp", 1.5)).toBe("3 tbsp");
  expect(scaleMeasure("2 cups", 0.5)).toBe("1 cup");
  expect(scaleMeasure("1 cup chopped", 2)).toBe("2 cups chopped");
  expect(scaleMeasure("800g", 1.5)).toBe("1200g");
  expect(scaleMeasure("to taste", 2)).toBe("to taste");
});
it("finds the ingredients a step uses", () => {
  const ingredients = [
    { name: "Chickpeas", amount: "400 g" },
    { name: "Fresh spinach", amount: "150 g" },
    { name: "Olive oil", amount: "2 tbsp" },
  ];
  const used = ingredientsInStep(
    { title: "Fry", body: "Heat the oil and add the chickpeas.", seconds: 0 },
    ingredients,
  ).map((i) => i.name);
  expect(used).toEqual(["Chickpeas", "Olive oil"]);
});
it("turns long methods into short step titles and timers", () => {
  expect(stepTitle("Preheat the oven to 200C. Grease a tin.")).toMatch(/^Preheat the oven/);
  expect(stepSeconds("Simmer for 20 minutes, then rest 5 minutes.")).toBe(1200);
  expect(
    instructionSteps(
      "STEP 1\nBring a large pot of salted water to the boil.\nSTEP 2\nAdd the pasta and cook until al dente.\nNotes\nKeeps for two days.",
    ),
  ).toEqual(["Bring a large pot of salted water to the boil.", "Add the pasta and cook until al dente."]);
});
