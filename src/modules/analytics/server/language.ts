// Names and flags for language codes such as "es-VE" or "en".
import * as flags from "country-flag-icons/string/3x2";
import type { Ranking } from "./report";

/** The preferred language of the browser, as it announces it with every request. */
export function browserLanguage(headers: Headers) {
  return /^\s*([a-z]{2,3}(?:-[a-z0-9]{2,4}){0,2})/i.exec(headers.get("accept-language") ?? "")?.[1].slice(0, 12) ?? "";
}

/** Adds to each code its name and the flag of its country, or of the main country of the language. */
export function withFlags(ranking: Ranking, locale: string): Ranking {
  const names = new Intl.DisplayNames([locale], { type: "language" });
  return ranking.map((entry) => {
    try {
      const tag = new Intl.Locale(entry.label);
      const region = /^[A-Z]{2}$/.test(tag.region ?? "") ? tag.region! : new Intl.Locale(tag.language).maximize().region ?? "";
      const svg = (flags as Record<string, string>)[region];
      const name = names.of(tag.region ? `${tag.language}-${tag.region}` : tag.language) ?? entry.label;
      return { ...entry, name: name.charAt(0).toUpperCase() + name.slice(1), flag: svg ? `data:image/svg+xml,${encodeURIComponent(svg)}` : "" };
    } catch {
      return entry;
    }
  });
}
