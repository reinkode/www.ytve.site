import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { locales } from "@/i18n/config";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    { path: "", priority: 1 },
    { path: "privacy/", priority: 0.2 },
  ];
  return pages.flatMap(({ path, priority }) => {
    const languages = Object.fromEntries(locales.map((locale) => [locale, `${site.url}/${locale}/${path}`]));
    return locales.map((locale) => ({ url: `${site.url}/${locale}/${path}`, priority, alternates: { languages } }));
  });
}
