import LanguageSwitcher from "@/components/LanguageSwitcher";
import type { Dictionary } from "@/content/en";
import { site } from "@/content/site";
import type { Locale } from "@/i18n/config";

const sections = ["method", "videos", "services", "about"] as const;

export default function Header({ locale, t }: { locale: Locale; t: Dictionary["header"] }) {
  return (
    <header className="sticky top-0 z-20 border-b border-mist bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <a href="#home" className="flex items-center gap-2 font-display text-xl font-extrabold sm:text-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-ve.png" alt="" width={40} height={40} />
          <span className="hidden whitespace-nowrap min-[400px]:inline">{site.name}</span>
        </a>
        <nav aria-label={t.navLabel} className="hidden gap-7 md:flex">
          {sections.map((id) => (
            <a key={id} href={`#${id}`} className="hover:text-brand">{t.nav[id]}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher locale={locale} label={t.switchLanguage} />
          <a href={site.subscribe} target="_blank" rel="noopener noreferrer" className="btn btn-brand !px-4 !py-2 !text-lg">
            {t.subscribe}
          </a>
        </div>
      </div>
    </header>
  );
}
