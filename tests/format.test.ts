import { expect, it, vi } from "vitest";
vi.mock("../src/i18n/index", () => ({ useLanguage: vi.fn() }));
import { formatDecimal } from "../src/i18n/format";
import { kgToLb, lbToKg } from "../src/domain/goals";
it("writes decimals the way each language does", () => {
  expect(formatDecimal(70.5, "de")).toBe("70,5");
  expect(formatDecimal(70.5, "en")).toBe("70.5");
  expect(formatDecimal(70, "de")).toBe("70");
  expect(formatDecimal(70, "de", 1, 1)).toBe("70,0");
  expect(formatDecimal(0.25, "de", 2)).toBe("0,25");
});
it("keeps every tenth of a pound after saving in kilograms", () => {
  for (let i = 770; i <= 4400; i++) {
    const kg = Math.round(lbToKg(i / 10) * 100) / 100;
    expect(Math.round(kgToLb(kg) * 10)).toBe(i);
  }
});
