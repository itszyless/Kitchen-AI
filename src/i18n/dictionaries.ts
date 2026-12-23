import type { Language } from "./languages";

type Dictionary = Record<string, string>;
const loaders: Partial<Record<Language, () => Promise<{ default: unknown }>>> =
  {
    de: () => import("./de.json"),
    es: () => import("./es.json"),
    fr: () => import("./fr.json"),
    it: () => import("./it.json"),
    pt: () => import("./pt.json"),
    nl: () => import("./nl.json"),
    pl: () => import("./pl.json"),
    tr: () => import("./tr.json"),
    sv: () => import("./sv.json"),
    da: () => import("./da.json"),
    nb: () => import("./nb.json"),
    fi: () => import("./fi.json"),
    cs: () => import("./cs.json"),
    sk: () => import("./sk.json"),
    hu: () => import("./hu.json"),
    ro: () => import("./ro.json"),
    hr: () => import("./hr.json"),
    sl: () => import("./sl.json"),
    bg: () => import("./bg.json"),
    el: () => import("./el.json"),
    uk: () => import("./uk.json"),
    ru: () => import("./ru.json"),
    ja: () => import("./ja.json"),
    ko: () => import("./ko.json"),
    zh: () => import("./zh.json"),
    id: () => import("./id.json"),
    vi: () => import("./vi.json"),
    th: () => import("./th.json"),
    hi: () => import("./hi.json"),
  };

/** Languages with a dictionary in this build. */
export const dictionaryLanguages = Object.keys(loaders) as Language[];
/** Dictionaries in memory. English needs none: the source text is the key. */
export const dictionaries: Partial<Record<Language, Dictionary>> = {};

/** Loads one language. Each dictionary is its own chunk on the web. */
export async function loadDictionary(code: Language) {
  if (code === "en" || dictionaries[code]) return;
  const module = await loaders[code]?.();
  if (module) dictionaries[code] = module.default as Dictionary;
}
