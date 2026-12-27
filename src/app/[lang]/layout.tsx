import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import Tracker from "@/modules/analytics/client/Tracker";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource-variable/source-sans-3";
import "../globals.css";
import { dictionaries } from "@/content/dictionaries";
import { site } from "@/content/site";
import { isLocale, locales } from "@/i18n/config";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { title, description, ogImageAlt } = dictionaries[lang].meta;
  const images = [{ url: `/og-${lang}.png`, width: 1200, height: 630, alt: ogImageAlt }];
  return {
    metadataBase: new URL(site.url),
    title,
    description,
    alternates: { canonical: `/${lang}/`, languages: { en: "/en/", es: "/es/", "x-default": "/en/" } },
    openGraph: { title, description, url: `/${lang}/`, siteName: site.name, locale: lang, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const data = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: site.name,
    url: `${site.url}/${lang}/`,
    logo: `${site.url}/logo-ve.png`,
    description: dictionaries[lang].meta.description,
    founder: { "@type": "Person", name: site.author },
    sameAs: [site.channel],
  };
  return (
    <html lang={lang}>
      <body>
        {children}
        <Tracker locale={lang} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      </body>
    </html>
  );
}
