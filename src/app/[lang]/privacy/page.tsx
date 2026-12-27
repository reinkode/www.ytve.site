import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { dictionaries } from "@/content/dictionaries";
import { privacy } from "@/content/privacy";
import { site } from "@/content/site";
import { isLocale } from "@/i18n/config";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return {
    title: `${privacy[lang].title} | ${site.name}`,
    alternates: {
      canonical: `/${lang}/privacy/`,
      languages: { en: "/en/privacy/", es: "/es/privacy/", "x-default": "/en/privacy/" },
    },
  };
}

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = privacy[lang];
  const { controller, email } = site.legal;
  return (
    <main className="container-page max-w-3xl py-12">
      <div className="flex items-center justify-between gap-4">
        <Link href={`/${lang}/`} className="underline underline-offset-4 hover:text-brand">{t.back}</Link>
        <LanguageSwitcher locale={lang} label={dictionaries[lang].header.switchLanguage} />
      </div>
      <h1 className="heading mt-10">{t.title}</h1>
      <p className="mt-3 text-muted">{t.updated}</p>
      <p className="mt-8">{t.controller(controller)}</p>
      <p className="mt-3">{email ? t.contactEmail(email) : t.contactChannel}</p>
      {!email && <a href={site.channel} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{site.channel}</a>}
      {t.sections.map((section) => (
        <section key={section.title} className="mt-10">
          <h2 className="text-3xl font-bold">{section.title}</h2>
          {section.paragraphs.map((paragraph) => <p key={paragraph} className="mt-3">{paragraph}</p>)}
        </section>
      ))}
    </main>
  );
}
