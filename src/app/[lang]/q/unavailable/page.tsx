import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/content/site";
import { isLocale } from "@/i18n/config";

// Where the short links of a deleted quiz can lead.
export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: { canonical: null, languages: {} } };

const text = {
  en: { title: "This quiz is no longer available", body: "The link you followed led to a quiz that has closed. You can still see our content or write to us.", home: "Go to the website", channel: "See the channel" },
  es: { title: "Este cuestionario ya no está disponible", body: "El enlace que seguiste llevaba a un cuestionario que se ha cerrado. Puedes seguir viendo nuestro contenido o escribirnos.", home: "Ir a la web", channel: "Ver el canal" },
};

export default async function Unavailable({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = text[lang];
  return (
    <main className="container-page max-w-2xl py-24 text-center">
      <h1 className="heading">{t.title}</h1>
      <p className="mt-4 text-muted">{t.body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link className="btn btn-brand" href={`/${lang}/`}>{t.home}</Link>
        <a className="underline underline-offset-4 hover:text-brand self-center" href={site.channel} target="_blank" rel="noopener noreferrer">{t.channel}</a>
      </div>
    </main>
  );
}
