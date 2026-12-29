"use client";
// The last screen: the call to book. The full report (report.tsx) is kept in the module, unused.
import { bookingUrl, type Locale } from "../config";
import type { Answers } from "../server/store";
import { labelOf, translator } from "./content";

export function Booking({ lang, answers }: { lang: Locale; answers: Answers }) {
  const L = translator(lang);
  const firstName = (answers.name ?? "").trim().split(/\s+/)[0];
  const notes = [
    `IG @${answers.instagram}`, answers.youtube && `YouTube ${answers.youtube}`, answers.niche && `Nicho: ${answers.niche}`,
    answers.goal_number && `Meta: ${answers.goal_number} ${labelOf("goal_unit", answers.goal_unit ?? "", "es")}`,
  ].filter(Boolean).join(" · ");
  const embed = bookingUrl.startsWith("https://cal.com/")
    ? `${bookingUrl}?${new URLSearchParams({ embed: "true", theme: "light", name: answers.name ?? "", email: answers.email ?? "", notes })}`
    : "";
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-base font-semibold text-brand">{L("Último paso|Last step")}</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
        {L("Analizamos juntos tu negocio y ordenamos contigo|Together we analyse your business and sort out")}{" "}
        <span className="text-brand">{L("tu servicio, tu estrategia de contenido y tus ventas|your service, your content strategy and your sales")}</span>
        {L(", para que factures más sin que todo dependa de ti.|, so you earn more without everything depending on you.")}
      </h1>
      <p className="mt-4 text-xl"><strong className="text-brand">{firstName}</strong>{L(", agenda tu llamada y lo ponemos en marcha.|, book your call and let’s get started.")}</p>
      {embed ? (
        <iframe src={embed} title={L("Agendar mi llamada|Book my call")} className="mt-6 h-[720px] w-full rounded-2xl border border-navy/10 bg-white" />
      ) : (
        <a className="btn btn-brand mt-6" href={bookingUrl || `/${lang}/#contact`} target="_blank" rel="noopener noreferrer">{L("Agendar mi llamada|Book my call")}</a>
      )}
    </main>
  );
}
