"use client";
import { localeCookie, type Locale } from "@/i18n/config";

export default function LanguageSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const other: Locale = locale === "en" ? "es" : "en";

  return (
    <a
      href={`/${other}/`}
      hrefLang={other}
      aria-label={label}
      title={label}
      onClick={(event) => {
        document.cookie = `${localeCookie}=${other}; path=/; max-age=31536000; samesite=lax`;
        // Keep the visitor on the same page and section.
        const path = window.location.pathname.replace(`/${locale}/`, `/${other}/`);
        event.currentTarget.href = `${path}${window.location.hash}`;
      }}
      className="rounded-md border-2 border-navy/30 px-2 py-1 font-display text-lg font-bold uppercase hover:border-navy"
    >
      {other}
    </a>
  );
}
