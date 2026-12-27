import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { locales } from "@/i18n/config";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(locales.map((locale) => [locale, `${site.url}/${locale}/`]));
  return locales.map((locale) => ({
    url: `${site.url}/${locale}/`,
    changeFrequency: "weekly",
    priority: 1,
    alternates: { languages },
  }));
}
