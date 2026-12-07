import * as WebBrowser from "expo-web-browser";
import { useLanguage } from "@/i18n";

// Public legal pages, published from docs/legal with GitHub Pages.
const base = "https://itszyless.github.io/Kitchen-AI/legal";
const pages = {
  privacy: { en: "privacy-policy", de: "datenschutz" },
  terms: { en: "terms", de: "nutzungsbedingungen" },
  imprint: { en: "imprint", de: "imprint" },
  deleteAccount: { en: "delete-account", de: "delete-account" },
} as const;
export type LegalPage = keyof typeof pages;

export const legalUrl = (page: LegalPage, language: string = "en") =>
  `${base}/${pages[page][language === "de" ? "de" : "en"]}`;

export const openLegal = (page: LegalPage) =>
  void WebBrowser.openBrowserAsync(
    legalUrl(page, useLanguage.getState().language),
  ).catch(() => {});
