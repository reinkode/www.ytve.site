// The quiz manager inside the dashboard: addresses, state and answers.
import Link from "next/link";
import { siteUrl } from "@/modules/analytics/config";
import type { SectionStats } from "@/modules/analytics/sections";
import { LocalTime } from "@/modules/analytics/dashboard/controls";
import { Icon } from "@/modules/analytics/dashboard/icons";
import { linksText } from "@/modules/analytics/dashboard/links-text";
import { CopyButton } from "@/modules/analytics/dashboard/qr";
import { listShortlinks } from "@/modules/analytics/server/shortlinks";
import { aliasesOf, linkBase } from "@/modules/analytics/shared/link-url";
import { linkFolder, quizPath, unavailablePath, type Locale } from "../config";
import { linksTo } from "../server/links";
import { listQuizzes, listResponses } from "../server/store";
import { quizTypes } from "../types";
import { labelOf, questionNames } from "../youtube-plan/content";
import { addQuiz, editQuizName, linkQuizAddress, removeQuiz, removeResponse, toggleQuiz, unlinkQuizAddress } from "./actions";
import { LinkExisting, UnlinkButton } from "./link-buttons";
import { ConfirmButton, DeleteQuizButton } from "./confirm-button";
import { PlayButton } from "./play-button";
import { QuizStats } from "./stats";
import { quizText } from "./text";
import { Help } from "@/modules/analytics/dashboard/help";

// The same colours as active and paused links.
const states = { active: "bg-[#006300]/10 text-[#006300]", paused: "bg-[#b45309]/10 text-[#b45309]" };
const card = "rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";
const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const tool = "cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-1.5 text-base hover:border-brand hover:text-brand";

export async function QuizzesView({ locale, canEdit, stats }: { locale: Locale; canEdit: boolean; stats: SectionStats }) {
  const t = quizText[locale];
  const quizzes = await listQuizzes();
  const shortlinks = await listShortlinks();
  // Answers carry personal data: only for those who may edit.
  const responses = canEdit ? await listResponses() : null;
  // The address people are given: the short link if there is one, else the quiz's own.
  const addressOf = (token: string) => {
    const [first] = linksTo(shortlinks, token);
    return first ? `${linkBase(first.domain).replace(/^https:\/\/(www\.)?/, "")}/${first.slug}` : `${quizPath(token)}/ (${t.noLink})`;
  };
  const generated = (type: string) => quizzes.filter((quiz) => quiz.type === type).map((quiz) => addressOf(quiz.token)).join(", ") || t.notYet;

  return (
    <section aria-labelledby="quizzes-title">
      <h2 id="quizzes-title" className="mt-4 text-3xl font-bold">{t.title}<Help topic="quizzes" locale={locale} /></h2>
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
        const others = shortlinks.filter((s) => !linked.includes(s)).map((s) => ({ slug: s.slug, label: [s.slug, ...aliasesOf(s)].map((n) => `/${n}`).join(", "), destination: s.destination }));
        return (
          <li key={quiz.token} className={`rounded-2xl border border-l-8 border-navy/10 bg-white p-4 shadow-sm ${paused ? "border-l-[#b45309]" : "border-l-[#006300]"}`}>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex w-28 shrink-0 justify-center rounded-full px-2 py-1 text-sm font-bold uppercase ${paused ? states.paused : states.active}`}>{paused ? `❚❚ ${t.paused}` : `● ${t.active}`}</span>
              <div className="min-w-40 grow">
                <h3 className="break-all text-2xl font-bold">{quiz.name}</h3>
                <p className="break-all text-sm text-muted">{addressOf(quiz.token)}</p>
              </div>
              {canEdit && (paused && linked.length === 0 ? (
                <PlayButton action={toggleQuiz} token={quiz.token} linkHref={link}
                  t={{ label: t.resume, question: t.noLinkQuestion.replace("{name}", quiz.name), cancel: t.cancel, anyway: t.playAnyway, create: t.playAndLink }} />
              ) : (
                <form action={toggleQuiz}>
                  <input type="hidden" name="token" value={quiz.token} />
                  <input type="hidden" name="enabled" value={paused ? "1" : "0"} />
                  <button type="submit" className={paused ? "btn btn-brand cursor-pointer" : tool}>{paused ? t.resume : t.pause}</button>
                </form>
              ))}
              <Link prefetch={false} className={`${tool} inline-flex items-center gap-1`} href={`/dashboard/?${new URLSearchParams({ view: "quizzes", ...stats.period.params, quiz: quiz.token })}#quiz-stats`}>
                <Icon name="chart" className="size-4" />{linksText[locale].stats}
              </Link>
              <a className={tool} href={`/dashboard/quiz/${quiz.token}/`} target="_blank" rel="noopener noreferrer">{t.open}</a>
              {canEdit && (
                <DeleteQuizButton action={removeQuiz} token={quiz.token} links={names} fallback={unavailablePath} className={`${tool} text-brand`}
                  t={{ label: t.remove, question: t.removeQuestion.replace("{name}", quiz.name), cancel: t.cancel, warning: t.linksWarning, keep: t.keepLinks, keepHint: t.keepLinksHint, destination: t.destination, drop: t.dropLinks, dropHint: t.dropLinksHint }} />
              )}
            </div>
            <details className="mt-2">
              <summary className="w-fit cursor-pointer text-base underline underline-offset-4 hover:text-brand">{t.manage}{responses ? ` · ${t.responses}: ${answers.length}` : ""}</summary>
              <p className="mt-2 text-sm text-muted">{quizTypes[quiz.type]?.name[locale] ?? quiz.type} · <LocalTime value={quiz.created_at} /><Help topic="manageQuiz" locale={locale} /></p>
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
                      {canEdit && (
                        <UnlinkButton action={unlinkQuizAddress} token={quiz.token} name={name} fallback={unavailablePath}
                          t={{ label: t.unlink, destination: t.destination, cancel: t.cancel, question: (i > 0 ? t.unlinkAlias : aliasesOf(l).length ? t.unlinkWithAliases : t.unlinkLink)
                            .replace("{name}", `/${name}`).replace("{aliases}", aliasesOf(l).map((a) => `/${a}`).join(", ")) }} />
                      )}
                    </li>
                  )))}
                </ul>
              )}
              {paused && <p className="mt-1 text-sm text-muted">{t.pausedHint}</p>}
              {canEdit && others.length > 0 && (
                <LinkExisting action={linkQuizAddress} token={quiz.token} links={others}
                  t={{ label: t.linkExisting, pick: t.pickLink, button: t.link, cancel: t.cancel, question: `${t.linkQuestion}${paused ? ` ${t.linkPaused}` : ""}` }} />
              )}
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
                <div className="mt-2"><Help topic="responses" locale={locale} /></div>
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
            <Help topic="createQuiz" locale={locale} />
            <label className="min-w-48">{t.type}
              <select name="type" className={field}>{Object.entries(quizTypes).map(([id, type]) => <option key={id} value={id}>{type.name[locale]} · {generated(id)}</option>)}</select>
            </label>
            <button type="submit" className="btn btn-brand cursor-pointer">{t.create}</button>
          </form>
        </details>
      )}

      {quizzes.length > 0 && <QuizStats canEdit={canEdit} locale={locale} quizzes={quizzes} shortlinks={shortlinks} stats={stats} />}
    </section>
  );
}
