export const locales = ["en", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
/** Cookie that remembers the language picked by the visitor. */
export const localeCookie = "lang";

export function isLocale(value: unknown): value is Locale {
  return locales.includes(value as Locale);
}

/** Returns the first supported language of an Accept-Language header, or the default one. */
export function matchLocale(acceptLanguage: string | null): Locale {
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { language: tag.split("-")[0].toLowerCase(), quality: q ? Number(q.slice(2)) : 1 };
    })
    .filter((entry) => entry.quality > 0)
    .sort((a, b) => b.quality - a.quality);

  return preferred.map((entry) => entry.language).find(isLocale) ?? defaultLocale;
}
