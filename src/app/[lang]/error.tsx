"use client";
import { useParams } from "next/navigation";
import ErrorScreen from "@/components/ErrorScreen";
import { dictionaries } from "@/content/dictionaries";
import { defaultLocale, isLocale } from "@/i18n/config";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const { lang } = useParams();
  const t = dictionaries[isLocale(lang) ? lang : defaultLocale].errors;
  return (
    <ErrorScreen code="500" title={t.serverTitle} text={t.serverText} homeLabel={t.home}>
      <button type="button" onClick={() => retry()} className="btn btn-outline cursor-pointer">{t.retry}</button>
    </ErrorScreen>
  );
}
