"use client";
import "./globals.css";
import ErrorScreen from "@/components/ErrorScreen";
import { dictionaries } from "@/content/dictionaries";
import { matchLocale } from "@/i18n/config";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const locale = matchLocale(typeof navigator === "undefined" ? null : navigator.language);
  const t = dictionaries[locale].errors;
  return (
    <html lang={locale}>
      <body>
        <title>{`${t.serverTitle} | YouTube con VE`}</title>
        <ErrorScreen code="500" title={t.serverTitle} text={t.serverText} homeLabel={t.home}>
          <button type="button" onClick={() => retry()} className="btn btn-outline cursor-pointer">{t.retry}</button>
        </ErrorScreen>
      </body>
    </html>
  );
}
