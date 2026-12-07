import { describe, expect, it, vi } from "vitest";
vi.mock("expo-web-browser", () => ({ openBrowserAsync: vi.fn() }));
vi.mock("@/i18n", () => ({ useLanguage: { getState: () => ({ language: "en" }) } }));
import { legalUrl } from "@/lib/legal";

describe("legal links", () => {
  it("opens the German pages for German users", () => {
    expect(legalUrl("privacy", "de")).toBe(
      "https://itszyless.github.io/Kitchen-AI/legal/datenschutz",
    );
    expect(legalUrl("terms", "de")).toMatch(/nutzungsbedingungen$/);
  });
  it("falls back to English", () => {
    expect(legalUrl("privacy", "fr")).toMatch(/privacy-policy$/);
    expect(legalUrl("deleteAccount")).toMatch(/delete-account$/);
  });
});
