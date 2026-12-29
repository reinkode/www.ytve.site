"use client";
// The last screen: the discovery call, booked in Cal.com with what the quiz already knows.
// The full report (report.tsx) is kept in the module, unused.
import Cal, { getCalApi } from "@calcom/embed-react";
import { useEffect } from "react";
import { bookingCalendar, type Locale } from "../config";
import type { Answers } from "../server/store";
import { labelOf, questionNames, translator } from "./content";

const namespace = "discovery";
// Cal has a field for each of these; everything else travels in its notes.
const ownFields = ["name", "email", "country_code", "phone"];

/** The answers as the team reads them before the call, in Spanish. */
function summary(answers: Answers, phone: string) {
  const lines = Object.entries(answers)
    .filter(([key, value]) => value && !ownFields.includes(key))
    .map(([key, value]) => `${questionNames[key]?.[1] ?? key}: ${key === "sentence_unknown" ? "sí" : labelOf(key, value, "es")}`);
  return [phone && `WhatsApp: ${phone}`, ...lines].filter(Boolean).join("\n");
}

export function Booking({ lang, answers, preview }: { lang: Locale; answers: Answers; preview?: boolean }) {
  const L = translator(lang);
  const firstName = (answers.name ?? "").trim().split(/\s+/)[0];
  const digits = (answers.phone ?? "").replace(/\D/g, "");
  const phone = digits ? `+${answers.country_code ?? ""}${digits}` : "";

  useEffect(() => {
    (async () => {
      const cal = await getCalApi({ namespace });
      cal("ui", { hideEventTypeDetails: false, layout: "month_view" });
    })();
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-base font-semibold text-brand">{L("Último paso|Last step")}</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
        <span className="text-brand">{firstName}</span>{L(", agenda tu llamada de descubrimiento.|, book your discovery call.")}
      </h1>
      <p className="mt-4 text-xl">
        {L("Analizamos juntos tu negocio y ordenamos contigo tu servicio, tu estrategia de contenido y tus ventas, para que factures más sin que todo dependa de ti.|Together we analyse your business and sort out your service, your content strategy and your sales, so you earn more without everything depending on you.")}
      </p>
      <p className="mt-2 text-base text-muted">{L("Elige día y hora. Tus datos ya van rellenados.|Pick a day and time. Your details are already filled in.")}</p>
      {preview && <p role="status" className="mt-2 text-base font-semibold text-brand">{L("Ojo: el calendario es real; si confirmas una cita, se crea.|Careful: the calendar is real; a booking you confirm is made.")}</p>}
      <div className="mt-6 min-h-[600px]">
        <Cal namespace={namespace} calLink={bookingCalendar}
          style={{ width: "100%", height: "100%", overflow: "scroll" }}
          config={{
            layout: "month_view", useSlotsViewOnSmallScreen: "true", theme: "light",
            name: answers.name ?? "", email: answers.email ?? "", notes: summary(answers, phone),
            ...(phone && { attendeePhoneNumber: phone }),
          }} />
      </div>
      {/* In case a blocker or the network keeps the calendar from loading. */}
      <p className="mt-4 text-center text-base">
        <a className="underline underline-offset-4 hover:text-brand" href={`https://cal.com/${bookingCalendar}?${new URLSearchParams({ name: answers.name ?? "", email: answers.email ?? "" })}`} target="_blank" rel="noopener noreferrer">
          {L("¿No ves el calendario? Ábrelo aquí|Can’t see the calendar? Open it here")}
        </a>
      </p>
    </main>
  );
}
