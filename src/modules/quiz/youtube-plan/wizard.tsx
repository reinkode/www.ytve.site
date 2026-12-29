"use client";
// One question per screen, then the report.
import { useEffect, useRef, useState } from "react";
import { brand, type Locale } from "../config";
import type { Answers } from "../server/store";
import type { ChannelData } from "./calc";
import { goalUnits, niches, questions, sections, steps, translator, type Question } from "./content";
import { Report } from "./report";

const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-3 text-base focus:border-brand";
const choice = "flex cursor-pointer items-center gap-3 rounded-xl border-2 border-navy/15 bg-white px-4 py-3 transition hover:border-brand has-[:checked]:border-brand has-[:checked]:bg-brand/10";

export function Wizard({ token, initialLang }: { token: string; initialLang: Locale }) {
  const [lang, setLang] = useState<Locale>(initialLang);
  const [answers, setAnswers] = useState<Answers>({});
  const [consent, setConsent] = useState(false);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [channel, setChannel] = useState<ChannelData | null>(null);
  const [loading, setLoading] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const advancing = useRef(false);
  const L = translator(lang);
  const step = steps[index];

  useEffect(() => {
    if (index) heading.current?.focus();
    window.scrollTo(0, 0);
  }, [index, done]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const set = (key: string, value: string) => setAnswers((a) => ({ ...a, [key]: value }));
  const next = () => {
    setError("");
    setIndex((i) => Math.min(steps.length - 1, i + 1));
  };
  const bind = (key: string) => ({ name: key, value: answers[key] ?? "", onChange: (e: { target: { value: string } }) => set(key, e.target.value) });

  async function finish() {
    setDone(true);
    setLoading(true);
    // Failing to save must not keep the person from their report.
    fetch("/api/quiz/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, lang, consent, answers }), keepalive: true }).catch(() => {});
    if (answers.youtube) {
      const data = await fetch(`/api/quiz/channel/?${new URLSearchParams({ token, channel: answers.youtube })}`)
        .then((r) => r.json() as Promise<ChannelData>)
        .catch((): ChannelData => ({ state: "error" }));
      setChannel(data);
    }
    setLoading(false);
  }

  function submitAbout() {
    const instagram = (answers.instagram ?? "").trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").split(/[/?#]/)[0].toLowerCase();
    if (!/^[a-z0-9._]{1,30}$/.test(instagram)) return setError(L("Escribe un usuario válido, por ejemplo @tuusuario.|Enter a valid handle, for example @yourhandle."));
    if (answers.phone && !answers.country_code) return setError(L("Añade el código de área de tu país (por ejemplo 34).|Add your country’s area code (for example 34)."));
    if (answers.niche === "other" && !answers.niche_other?.trim()) return setError(L("Cuéntanos tu nicho.|Tell us your niche."));
    set("instagram", instagram);
    next();
  }

  const title = (text: React.ReactNode) => <h1 ref={heading} tabIndex={-1} className="text-3xl font-extrabold outline-none sm:text-4xl">{text}</h1>;
  const kicker = (text: string) => <p className="mb-2 text-base font-semibold text-brand">{text}</p>;
  const problem = <p role="alert" className="mt-3 min-h-6 text-base text-brand">{error}</p>;

  function pick(q: Question) {
    const layout = q.look === "big" ? "sm:grid-cols-3" : q.look === "chips" ? "sm:grid-cols-2" : "";
    return (
      <>
        {kicker(L(sections[q.section]))}
        {title(L(q.title))}
        {q.hint && <p className="mt-2 text-base text-muted">{L(q.hint)}</p>}
        <div role="radiogroup" aria-label={L(q.title)} className={`mt-6 grid gap-3 ${layout}`}>
          {q.options.map(([key, label]) => (
            <label key={key} className={choice}>
              <input type="radio" name={q.id} className="size-4 shrink-0 accent-brand" checked={answers[q.id] === key} onChange={() => {}}
                onClick={() => {
                  set(q.id, key);
                  if (advancing.current) return;
                  advancing.current = true;
                  // Long enough to see what was chosen.
                  setTimeout(() => {
                    advancing.current = false;
                    next();
                  }, 260);
                }} />
              <span>{L(label)}</span>
            </label>
          ))}
        </div>
      </>
    );
  }

  function screen() {
    if (step === "about")
      return (
        <form onSubmit={(e) => { e.preventDefault(); submitAbout(); }}>
          {kicker(L("Empecemos|Let’s start"))}
          {title(<>{L("Cuéntanos de ti.|Tell us about you.")} <span className="text-brand">{L("Recibe tu plan.|Get your plan.")}</span></>)}
          <label className="mt-6 block">{L("Tu usuario de Instagram|Your Instagram handle")}<input {...bind("instagram")} required maxLength={80} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={L("@tuusuario|@yourhandle")} className={field} /></label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label>{L("Nombre|Name")}<input {...bind("name")} required maxLength={100} autoComplete="given-name" className={field} /></label>
            <label>{L("Correo electrónico|Email")}<input {...bind("email")} type="email" required maxLength={254} autoComplete="email" className={field} /></label>
          </div>
          <fieldset className="mt-4">
            <legend>{L("Teléfono (opcional)|Phone (optional)")}</legend>
            <p className="text-sm text-muted">{L("Primero el código de área de tu país (por ejemplo 34, 52 o 1) y después tu número.|First your country’s area code (for example 34, 52 or 1), then your number.")}</p>
            <div className="grid grid-cols-[6rem_1fr] gap-2">
              <input name="country_code" value={answers.country_code ?? ""} onChange={(e) => set("country_code", e.target.value.replace(/\D/g, ""))} inputMode="numeric" maxLength={4} autoComplete="tel-country-code" aria-label={L("Código de área|Area code")} placeholder="34" className={field} />
              <input {...bind("phone")} type="tel" maxLength={30} autoComplete="tel-national" aria-label={L("Número de teléfono|Phone number")} className={field} />
            </div>
          </fieldset>
          <label className="mt-4 block">{L("Canal de YouTube (opcional)|YouTube channel (optional)")}
            <span className="block text-sm text-muted">{L("Si ya tienes uno, pega el enlace o tu @.|If you already have one, paste the link or your @.")}</span>
            <input {...bind("youtube")} maxLength={200} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={L("youtube.com/@tucanal|youtube.com/@yourchannel")} className={field} />
          </label>
          <label className="mt-4 block">{L("¿En qué nicho estás?|What niche are you in?")}
            <select {...bind("niche")} required className={field}>
              <option value="" disabled>{L("Elige una opción|Pick an option")}</option>
              {niches.map(([key, label]) => <option key={key} value={key}>{L(label)}</option>)}
            </select>
          </label>
          {answers.niche === "other" && <label className="mt-4 block">{L("Cuéntanos cuál|Tell us which one")}<input {...bind("niche_other")} maxLength={100} className={field} /></label>}
          <label className="mt-4 flex items-start gap-3 text-base">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1.5 size-4 accent-brand" />
            <span>{L("Acepto que se guarden mis datos y respuestas para preparar mi plan y contactarme.|I agree that my details and answers are stored to prepare my plan and contact me.")}{" "}
              <a href={`/${lang}/privacy/`} target="_blank" className="underline underline-offset-4">{L("Privacidad|Privacy")}</a></span>
          </label>
          {problem}
          <button type="submit" className="btn btn-brand mt-2 w-full cursor-pointer">{L("Continuar|Continue")}</button>
        </form>
      );
    if (step === "goal")
      return (
        <form onSubmit={(e) => { e.preventDefault(); finish(); }}>
          {kicker(L(sections[3]))}
          {title(L("Tu meta para los próximos 90 días|Your goal for the next 90 days"))}
          <p className="mt-2 text-base text-muted">{L("Un número. El plan funciona hacia atrás desde aquí.|One number. The plan works backwards from it.")}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_10rem]">
            <select {...bind("goal_unit")} required aria-label={L("Unidad|Unit")} className={field}>
              <option value="" disabled>{L("Elige la unidad|Pick a unit")}</option>
              {goalUnits.map(([key, label]) => <option key={key} value={key}>{L(label)}</option>)}
            </select>
            <input {...bind("goal_number")} type="number" min={1} max={1000000000} required inputMode="numeric" aria-label={L("Número|Number")} placeholder={L("Ej. 10 / 5000|e.g. 10 / 5000")} className={field} />
          </div>
          <button type="submit" className="btn btn-brand mt-6 w-full cursor-pointer">{L("Armar mi plan|Build my plan")}</button>
        </form>
      );
    if (step === "sentence")
      return (
        <form onSubmit={(e) => {
          e.preventDefault();
          if (!answers.sentence_unknown && (answers.sentence ?? "").trim().length < 10) return setError(L("Escribe una frase, o marca que aún no lo sabes.|Write a sentence, or tick that you don’t know yet."));
          next();
        }}>
          {kicker(L(sections[1]))}
          {title(L(questions.sentence.title))}
          <p className="mt-2 text-base text-muted">{L(questions.sentence.hint)}</p>
          <textarea {...bind("sentence")} rows={3} maxLength={240} aria-label={L(questions.sentence.title)} placeholder={L("Ej. Ayudo a fisioterapeutas nuevos a conseguir sus primeros pacientes privados|e.g. I help new physiotherapists land their first private patients")} className={field} />
          <label className={`mt-3 ${choice}`}><input type="checkbox" className="size-4 accent-brand" checked={Boolean(answers.sentence_unknown)} onChange={(e) => set("sentence_unknown", e.target.checked ? "yes" : "")} />{L("Todavía no lo sé|I don’t know yet")}</label>
          {problem}
          <button type="submit" className="btn btn-brand mt-2 w-full cursor-pointer">{L("Continuar|Continue")}</button>
        </form>
      );
    return pick(questions[step]);
  }

  const progress = done ? 100 : Math.round((index / steps.length) * 100);
  return (
    <div className="min-h-screen bg-mist">
      <header className="sticky top-0 z-20 border-b border-navy/10 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <a href={`/${lang}/`} className="flex shrink-0 items-center gap-2 font-display text-xl font-extrabold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.logo} alt="" className="size-9" />
            <span className="max-sm:sr-only">{brand.name}</span>
          </a>
          <div role="progressbar" aria-label={L("Avance|Progress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy/10">
            <div className="h-full bg-brand transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-sm tabular-nums text-muted" aria-hidden="true">{done ? "✓" : `${index + 1}/${steps.length}`}</span>
          <button type="button" className="cursor-pointer rounded-full border-2 border-navy/20 px-3 py-0.5 text-sm font-semibold hover:border-brand hover:text-brand"
            aria-label={lang === "en" ? "Cambiar a español" : "Switch to English"} onClick={() => setLang(lang === "en" ? "es" : "en")}>
            {lang === "en" ? "ES" : "EN"}
          </button>
        </div>
      </header>

      {done ? (
        loading ? (
          <main className="px-5 py-24 text-center" role="status">
            <span className="mx-auto block size-11 animate-spin rounded-full border-4 border-navy/15 border-t-brand motion-reduce:animate-none" />
            <h1 className="mt-5 text-3xl font-extrabold">{L("Armando tu diagnóstico…|Building your diagnosis…")}</h1>
          </main>
        ) : (
          <Report lang={lang} answers={answers} data={channel} />
        )
      ) : (
        <main className="mx-auto max-w-2xl px-4 py-8">
          {index > 0 && <button type="button" className="mb-3 cursor-pointer text-base font-semibold text-muted hover:text-brand" onClick={() => { setError(""); setIndex(index - 1); }}>← {L("Atrás|Back")}</button>}
          <div key={step} className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">{screen()}</div>
        </main>
      )}
    </div>
  );
}
