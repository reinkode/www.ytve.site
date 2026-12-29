// The quiz manager inside the dashboard: addresses, state and answers.
import { siteUrl } from "@/modules/analytics/config";
import { LocalTime } from "@/modules/analytics/dashboard/controls";
import { Icon } from "@/modules/analytics/dashboard/icons";
import { CopyButton } from "@/modules/analytics/dashboard/qr";
import { listShortlinks } from "@/modules/analytics/server/shortlinks";
import { aliasesOf, linkBase } from "@/modules/analytics/shared/link-url";
import { linkFolder, quizPath, unavailablePath, type Locale } from "../config";
import { linksTo } from "../server/links";
import { listQuizzes, listResponses } from "../server/store";
import { quizTypes } from "../types";
import { labelOf, questionNames } from "../youtube-plan/content";
import { addQuiz, editQuizName, removeQuiz, removeResponse, toggleQuiz } from "./actions";
import { ConfirmButton, DeleteQuizButton } from "./confirm-button";
import { quizText } from "./text";

// The same colours as active and paused links.
const states = { active: "bg-[#006300]/10 text-[#006300]", paused: "bg-[#b45309]/10 text-[#b45309]" };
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

      {quizzes.length === 0 && <p className="mt-4 text-muted">{t.empty}</p>}
      {quizzes.length > 0 && (
      <details open className="group/list mt-4">
        <summary className={`flex cursor-pointer list-none flex-wrap items-center gap-3 ${card}`}>
          <span className="inline-flex transition-transform group-open/list:rotate-90 motion-reduce:transition-none"><Icon name="chevron" className="size-5" /></span>
          <span className="inline-flex items-center gap-2 text-2xl font-bold"><Icon name="quiz" className="size-5 text-brand" />{t.title} ({quizzes.length})</span>
          <span className="ml-auto flex flex-wrap gap-2 text-sm font-semibold">
            <span className={`rounded-full px-3 py-1 ${states.active}`}>● {quizzes.filter((quiz) => quiz.enabled).length} · {t.active}</span>
            <span className={`rounded-full px-3 py-1 ${states.paused}`}>❚❚ {quizzes.filter((quiz) => !quiz.enabled).length} · {t.paused}</span>
          </span>
        </summary>
        <ul className="mt-2 space-y-2">
      {quizzes.map((quiz) => {
        const address = `${siteUrl}${quizPath(quiz.token)}/`;
        const answers = responses?.get(quiz.token) ?? [];
        const linked = linksTo(shortlinks, quiz.token);
        const names = linked.flatMap((l) => [l.slug, ...aliasesOf(l)]).map((name) => `/${name}`);
        const link = `/dashboard/?${new URLSearchParams({ view: "links", new: "1", destination: `${quizPath(quiz.token)}/`, title: quiz.name, folder: linkFolder })}`;
        const paused = !quiz.enabled;
        return (
          <li key={quiz.token} className={`rounded-2xl border border-l-8 border-navy/10 bg-white p-4 shadow-sm ${paused ? "border-l-[#b45309]" : "border-l-[#006300]"}`}>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex w-28 shrink-0 justify-center rounded-full px-2 py-1 text-sm font-bold uppercase ${paused ? states.paused : states.active}`}>{paused ? `❚❚ ${t.paused}` : `● ${t.active}`}</span>
              <h3 className="min-w-40 grow break-all text-2xl font-bold">{quiz.name}</h3>
              {canEdit && (
                <form action={toggleQuiz}>
                  <input type="hidden" name="token" value={quiz.token} />
                  <input type="hidden" name="enabled" value={paused ? "1" : "0"} />
                  <button type="submit" className={paused ? "btn btn-brand cursor-pointer" : tool}>{paused ? t.resume : t.pause}</button>
                </form>
              )}
              <a className={tool} href={`/dashboard/quiz/${quiz.token}/`} target="_blank" rel="noopener noreferrer">{t.open}</a>
            </div>
            <details className="mt-2">
              <summary className="w-fit cursor-pointer text-base underline underline-offset-4 hover:text-brand">{t.manage}{responses ? ` · ${t.responses}: ${answers.length}` : ""}</summary>
              <p className="mt-2 text-sm text-muted">{quizTypes[quiz.type]?.name[locale] ?? quiz.type} · <LocalTime value={quiz.created_at} /></p>
            {canEdit && (
              <details className="mt-2 text-base">
                <summary className="w-fit cursor-pointer underline underline-offset-4 hover:text-brand">{t.rename}</summary>
                <form key={quiz.name} action={editQuizName} className="mt-2 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="token" value={quiz.token} />
                  <label className="min-w-48 grow">{t.name}<input name="name" required maxLength={100} defaultValue={quiz.name} className={field} /></label>
                  <button type="submit" className={tool}>{t.save}</button>
                </form>
              </details>
            )}
            {canEdit && (
              <div className="mt-3 flex flex-wrap gap-2">
                <a className={tool} href={link}>{t.toLink}</a>
                <DeleteQuizButton action={removeQuiz} token={quiz.token} links={names} fallback={unavailablePath} className={`${tool} text-brand`}
                  t={{ label: t.remove, question: t.removeQuestion.replace("{name}", quiz.name), cancel: t.cancel, warning: t.linksWarning, keep: t.keepLinks, keepHint: t.keepLinksHint, destination: t.destination, drop: t.dropLinks, dropHint: t.dropLinksHint }} />
              </div>
            )}
            <div className="mt-3 text-base">
              <p className="font-semibold">{t.links}</p>
              {linked.length === 0 && <p className="text-muted">{t.noLinks}</p>}
              {linked.length > 0 && (
                <ul className="mt-1 space-y-1">
                  {linked.map((l) => [l.slug, ...aliasesOf(l)].map((name, i) => (
                    <li key={name} className="flex flex-wrap items-center gap-2">
                      <span className="break-all">{linkBase(l.domain)}/{name}</span>
                      {i > 0 && <span className="text-sm text-muted">{t.alias}</span>}
                      {(paused || !l.enabled) && <span className="rounded-full bg-mist px-2 text-sm text-muted">{t.paused}</span>}
                      <CopyButton value={`${linkBase(l.domain)}/${name}`} label={t.copy} done={t.copied} />
                    </li>
                  )))}
                </ul>
              )}
              {paused && <p className="mt-1 text-sm text-muted">{t.pausedHint}</p>}
              {linked.length > 0 && <a className="mt-1 inline-block underline underline-offset-4 hover:text-brand" href="/dashboard/?view=links">{t.seeLinks}</a>}
            </div>
            <details className="mt-3 text-base">
              <summary className="w-fit cursor-pointer text-muted hover:text-brand">{t.internal}</summary>
              <p className="mt-1 text-sm text-brand">{t.internalHint}</p>
              <p className="mt-1 break-all rounded-md bg-mist px-3 py-2">{address}</p>
              <span className="mt-1 flex text-base"><CopyButton value={address} label={t.copy} done={t.copied} /></span>
            </details>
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
            </details>
          </li>
        );
      })}
        </ul>
      </details>
      )}
      {canEdit && (
        <details className="mt-4" open={quizzes.length === 0}>
          <summary className="btn btn-brand w-fit cursor-pointer list-none">+ {t.create}</summary>
          <form action={addQuiz} className={`mt-3 flex flex-wrap items-end gap-3 text-base ${card}`}>
            <label className="min-w-48 grow">{t.name}<input name="name" required maxLength={100} className={field} /></label>
            <label className="min-w-48">{t.type}
              <select name="type" className={field}>{Object.entries(quizTypes).map(([id, type]) => <option key={id} value={id}>{type.name[locale]}</option>)}</select>
            </label>
            <button type="submit" className="btn btn-brand cursor-pointer">{t.create}</button>
          </form>
        </details>
      )}
    </section>
  );
}
