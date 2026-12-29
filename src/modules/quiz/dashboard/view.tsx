// The quiz manager inside the dashboard: addresses, state and answers.
import { siteUrl } from "@/modules/analytics/config";
import { LocalTime } from "@/modules/analytics/dashboard/controls";
import { CopyButton } from "@/modules/analytics/dashboard/qr";
import { listShortlinks } from "@/modules/analytics/server/shortlinks";
import { aliasesOf, linkBase } from "@/modules/analytics/shared/link-url";
import { linkFolder, quizPath, unavailablePath, type Locale } from "../config";
import { linksTo } from "../server/links";
import { listQuizzes, listResponses } from "../server/store";
import { quizTypes } from "../types";
import { labelOf, questionNames } from "../youtube-plan/content";
import { addQuiz, removeQuiz, removeResponse, toggleQuiz } from "./actions";
import { ConfirmButton, DeleteQuizButton } from "./confirm-button";
import { quizText } from "./text";

const card = "rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";
const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const tool = "cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-1.5 text-base hover:border-brand hover:text-brand";

export async function QuizzesView({ locale, canEdit }: { locale: Locale; canEdit: boolean }) {
  const t = quizText[locale];
  const quizzes = await listQuizzes();
  const shortlinks = await listShortlinks();
  // Answers carry personal data: only for those who may edit.
  const responses = canEdit ? await listResponses() : null;

  return (
    <section aria-labelledby="quizzes-title">
      <h2 id="quizzes-title" className="mt-4 text-3xl font-bold">{t.title}</h2>
      <p className="mt-1 text-base text-muted">{t.intro}</p>

      {canEdit && (
        <form action={addQuiz} className={`mt-4 flex flex-wrap items-end gap-3 text-base ${card}`}>
          <label className="min-w-48 grow">{t.name}<input name="name" required maxLength={100} className={field} /></label>
          <label className="min-w-48">{t.type}
            <select name="type" className={field}>{Object.entries(quizTypes).map(([id, type]) => <option key={id} value={id}>{type.name[locale]}</option>)}</select>
          </label>
          <button type="submit" className="btn btn-brand cursor-pointer">{t.create}</button>
        </form>
      )}

      {quizzes.length === 0 && <p className="mt-4 text-muted">{t.empty}</p>}
      {quizzes.map((quiz) => {
        const address = `${siteUrl}${quizPath(quiz.token)}/`;
        const answers = responses?.get(quiz.token) ?? [];
        const linked = linksTo(shortlinks, quiz.token);
        const names = linked.flatMap((l) => [l.slug, ...aliasesOf(l)]).map((name) => `/${name}`);
        const link = `/dashboard/?${new URLSearchParams({ view: "links", new: "1", destination: `${quizPath(quiz.token)}/`, title: quiz.name, folder: linkFolder })}`;
        return (
          <article key={quiz.token} className={`mt-4 ${card}`}>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-2xl font-bold">{quiz.name}</h3>
              <span className={`rounded-full px-2 text-sm font-semibold ${quiz.enabled ? "bg-[#006300]/10 text-[#006300]" : "bg-mist text-muted"}`}>{quiz.enabled ? t.active : t.paused}</span>
              <span className="text-sm text-muted">{quizTypes[quiz.type]?.name[locale] ?? quiz.type}</span>
              <span className="text-sm text-muted"><LocalTime value={quiz.created_at} /></span>
            </div>
            <p className="mt-2 break-all rounded-md bg-mist px-3 py-2 text-base">{address}</p>
            {linked.length > 0 && (
              <div className="mt-2 text-base">
                <p className="font-semibold">{t.links}</p>
                <ul className="mt-1 space-y-1">
                  {linked.map((l) => [l.slug, ...aliasesOf(l)].map((name, i) => (
                    <li key={name} className="flex flex-wrap items-center gap-2">
                      <span className="break-all">{linkBase(l.domain)}/{name}</span>
                      {i > 0 && <span className="text-sm text-muted">{t.alias}</span>}
                      {!l.enabled && <span className="rounded-full bg-mist px-2 text-sm text-muted">{t.paused}</span>}
                      <CopyButton value={`${linkBase(l.domain)}/${name}`} label={t.copy} done={t.copied} />
                    </li>
                  )))}
                </ul>
                <a className="mt-1 inline-block underline underline-offset-4 hover:text-brand" href="/dashboard/?view=links">{t.seeLinks}</a>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="flex items-center text-base"><CopyButton value={address} label={t.copy} done={t.copied} /></span>
              <a className={tool} href={`${quizPath(quiz.token)}/`} target="_blank" rel="noopener noreferrer">{t.open}</a>
              {canEdit && (
                <>
                  <a className={tool} href={link}>{t.toLink}</a>
                  <form action={toggleQuiz}>
                    <input type="hidden" name="token" value={quiz.token} />
                    <input type="hidden" name="enabled" value={quiz.enabled ? "0" : "1"} />
                    <button type="submit" className={tool}>{quiz.enabled ? t.pause : t.resume}</button>
                  </form>
                  <DeleteQuizButton action={removeQuiz} token={quiz.token} links={names} fallback={unavailablePath} className={`${tool} text-brand`}
                    t={{ label: t.remove, question: t.removeQuestion.replace("{name}", quiz.name), cancel: t.cancel, warning: t.linksWarning, keep: t.keepLinks, keepHint: t.keepLinksHint, destination: t.destination, drop: t.dropLinks, dropHint: t.dropLinksHint }} />
                </>
              )}
            </div>
            {responses && (
              <details className="mt-3 text-base">
                <summary className="cursor-pointer font-semibold">{t.responses} ({answers.length})</summary>
                {answers.length === 0 && <p className="mt-2 text-muted">{t.noResponses}</p>}
                {answers.map((response) => (
                  <details key={response.id} className="mt-2 rounded-lg border border-navy/10 p-3">
                    <summary className="cursor-pointer break-all">
                      <strong>{response.answers.name}</strong> · {response.answers.email} · <span className="text-muted"><LocalTime value={response.created_at} /></span>
                    </summary>
                    <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[14rem_1fr]">
                      {Object.entries(response.answers).filter(([key]) => key !== "name").map(([key, value]) => (
                        <div key={key} className="contents">
                          <dt className="text-muted">{questionNames[key]?.[locale === "en" ? 0 : 1] ?? key}</dt>
                          <dd className="break-words">{labelOf(key, value, locale)}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-3">
                      <ConfirmButton action={removeResponse} fields={{ id: String(response.id) }} label={t.removeResponse} question={t.removeResponseQuestion.replace("{name}", response.answers.name ?? "")} cancel={t.cancel} className={`${tool} text-brand`} />
                    </div>
                  </details>
                ))}
              </details>
            )}
          </article>
        );
      })}
    </section>
  );
}
