"use client";
import { useParams } from "next/navigation";
import ErrorScreen from "@/components/ErrorScreen";
import HomeRedirect from "@/components/HomeRedirect";
import { dictionaries } from "@/content/dictionaries";
import { defaultLocale, isLocale } from "@/i18n/config";

export default function NotFound() {
  const { lang } = useParams();
  const t = dictionaries[isLocale(lang) ? lang : defaultLocale].errors;
  return (
    <ErrorScreen code="404" title={t.notFoundTitle} text={t.notFoundText} homeLabel={t.home} note={<HomeRedirect t={t} />}>
      <a href="/#videos" className="btn btn-outline">{t.seeVideos}</a>
    </ErrorScreen>
  );
}
