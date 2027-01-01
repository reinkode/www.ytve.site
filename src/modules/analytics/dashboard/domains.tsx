"use client";
// The interactive parts of the domains section: adding, removing and checking a connection.
import { useRef, useState, useTransition } from "react";
import { siteHost, type Locale } from "../config";
import { dropDomain, saveDomain } from "./actions";
import { ConfirmDialog } from "./confirm-dialog";
import { activateDomain, checkDns, type Activation } from "./domain-actions";
import { domainsText } from "./domains-text";
import { Help } from "./help";

const plain = "cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-2 hover:border-brand hover:text-brand";

export function AddDomain({ locale }: { locale: Locale }) {
  const t = domainsText[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn btn-brand cursor-pointer" onClick={() => dialog.current?.showModal()}>+ {t.add}</button>
      <dialog ref={dialog} aria-label={t.add} className="rise m-auto w-[min(28rem,90vw)] rounded-2xl border border-navy/10 bg-white p-6 text-left text-navy shadow-2xl backdrop:bg-navy/60">
        <form action={saveDomain}>
          <h3 className="text-2xl font-bold">{t.add}<Help topic="addDomain" locale={locale} /></h3>
          <label className="mt-3 block">{t.name}<input name="domain" required maxLength={253} autoCapitalize="none" spellCheck={false} placeholder={t.placeholder} className="mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2" /></label>
          <p className="mt-2 text-sm text-muted">{t.addHint}</p>
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" className={plain} onClick={() => dialog.current?.close()}>{t.cancel}</button>
            <button type="submit" className="btn btn-brand cursor-pointer">{t.save}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function RemoveDomain({ locale, name, automatic }: { locale: Locale; name: string; automatic: boolean }) {
  const t = domainsText[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={`${plain} text-brand`} onClick={() => dialog.current?.showModal()}>{t.remove}</button>
      <ConfirmDialog ref={dialog} icon="trash" question={`${t.question.replace("{name}", name)} ${automatic ? t.removeAuto : t.removeByHand}`} cancel={t.cancel}>
        <form action={dropDomain} onSubmit={() => dialog.current?.close()}>
          <input type="hidden" name="domain" value={name} />
          <button type="submit" className="btn btn-brand cursor-pointer">{t.remove}</button>
        </form>
      </ConfirmDialog>
    </>
  );
}

type State = "ok" | "warn" | "bad";
type Line = { state: State; title: string; detail: string };
const marks: Record<State, [string, string]> = { ok: ["✓", "bg-[#006300]/10 text-[#006300]"], warn: ["!", "bg-[#b45309]/10 text-[#b45309]"], bad: ["✕", "bg-brand/10 text-brand"] };

/** Adds the alias at the hosting from here. */
export function ActivateDomain({ locale, name, added }: { locale: Locale; name: string; added: boolean }) {
  const t = domainsText[locale].activate;
  const [result, setResult] = useState<Activation>();
  const [busy, start] = useTransition();
  const [found, ip] = result?.detail.split("|") ?? [];
  const done = added || result?.state === "added" || result?.state === "already";
  return (
    <>
      <p>{t.intro.replace("{domain}", name)}</p>
      {!done && <button type="button" disabled={busy} className="btn btn-brand mt-3 cursor-pointer disabled:opacity-60" onClick={() => start(async () => setResult(await activateDomain(name)))}>{busy ? t.working : t.run}</button>}
      <div aria-live="polite">
        {done && <p className={`mt-3 rounded-xl px-4 py-3 font-bold ${marks.ok[1]}`}>{result?.state === "added" ? t.added : t.already}</p>}
        {result?.state === "dns" && <p className={`mt-3 rounded-xl px-4 py-3 ${marks.warn[1]}`}>{t.dns.replace("{found}", found).replace("{ip}", ip)}</p>}
        {result?.state === "failed" && <p className={`mt-3 rounded-xl px-4 py-3 ${marks.bad[1]}`}>{t.failed} {result.detail}</p>}
      </div>
    </>
  );
}

/** Opens the domain from this browser, as a visitor would, and asks who answers. */
async function reach(host: string) {
  try {
    const response = await fetch(`https://${host}/api/domain-check/`, { cache: "no-store", signal: AbortSignal.timeout(8_000) });
    const body = (await response.json()) as { app?: string; domain?: string };
    return body.app === siteHost ? { here: true, domain: body.domain ?? "" } : { here: false, domain: "" };
  } catch {
    return null;
  }
}

// One answer is not enough: while DNS changes spread, the same domain answers one time and not the next.
const TRIES = 5;
const PAUSE = 2_000;

export function ConnectionCheck({ locale, name, sub }: { locale: Locale; name: string; /** Empty when the name is not a subdomain. */ sub: string }) {
  const t = domainsText[locale].check;
  /** The attempt being made; zero while at rest. */
  const [attempt, setAttempt] = useState(0);
  const [lines, setLines] = useState<Line[]>([]);
  const [connected, setConnected] = useState<State>();

  // A subdomain is a single record: there is no "www" of it to look at.
  const attemptOnce = () => Promise.all([checkDns(name).catch(() => null), reach(name), sub ? null : reach(`www.${name}`)]);

  async function run() {
    setLines([]);
    setConnected(undefined);
    const tries: Awaited<ReturnType<typeof attemptOnce>>[] = [];
    for (let n = 1; n <= TRIES; n++) {
      setAttempt(n);
      if (n > 1) await new Promise((resolve) => setTimeout(resolve, PAUSE));
      tries.push(await attemptOnce());
    }
    const answered = tries.filter(([, root]) => root?.here && root.domain === name).length;
    const answers = answered > 0;
    const stable = answered === TRIES;
    // What was seen on any attempt: different servers may give different records.
    const seen = tries.flatMap(([dns]) => (dns ? [dns] : []));
    const union = (pick: (d: (typeof seen)[number]) => string[]) => [...new Set(seen.flatMap(pick))];
    const dns = seen.length
      ? {
          root: { a: union((d) => d.root.a), aaaa: union((d) => d.root.aaaa) },
          www: { a: union((d) => d.www.a), aaaa: union((d) => d.www.aaaa) },
          site: { a: union((d) => d.site.a), aaaa: union((d) => d.site.aaaa) },
          ip: union((d) => d.ip),
          caa: seen.some((d) => d.caa),
        }
      : null;
    const root = tries.map(([, r]) => r);
    const line = (state: State, title: string, detail: string): Line => ({ state, title, detail: detail.replaceAll("{domain}", name) });
    const found: Line[] = [
      stable ? line("ok", t.https, t.httpsOk)
        : answers ? line("warn", t.https, t.httpsSome.replace("{n}", String(answered)).replace("{total}", String(TRIES)))
        : root.some((r) => r?.here) ? line("bad", t.https, t.httpsName)
        : root.some(Boolean) ? line("bad", t.https, t.httpsOther)
        : line("bad", t.https, t.httpsNone),
    ];
    if (dns) {
      const root = [sub ? domainsText[locale].recordOf.replace("{sub}", sub) : t.root, dns.root, true] as const;
      for (const [title, records, main] of sub ? [root] : [root, [t.www, dns.www, false] as const]) {
        const values = records.a.join(", ");
        const matches = records.a.some((ip) => dns.site.a.includes(ip));
        const reached = main ? answers : tries.some(([, , www]) => www?.here);
        // An old record beside the right one makes the domain work only now and then.
        const extra = records.a.filter((ip) => !dns.site.a.includes(ip));
        found.push(
          !records.a.length ? line(main ? "bad" : "warn", title, t.noRecord.replace("{ip}", dns.ip.join(", ")))
            : matches && extra.length && !stable ? line("warn", title, t.extra.replace("{found}", extra.join(", ")).replace("{ip}", dns.ip.join(", ")))
            : matches ? line("ok", title, t.points.replace("{found}", values))
            : reached ? line("ok", title, t.proxied.replace("{found}", values))
            : line(main ? "bad" : "warn", title, t.elsewhere.replace("{found}", values).replace("{ip}", dns.ip.join(", "))),
        );
      }
      const stray = [...dns.root.aaaa, ...(sub ? [] : dns.www.aaaa)].filter((ip) => !dns.site.aaaa.includes(ip));
      found.push(!stray.length ? line("ok", t.aaaa, t.aaaaOk) : line(answers ? "ok" : "warn", t.aaaa, (answers ? t.proxied : t.aaaaStray).replace("{found}", [...new Set(stray)].join(", "))));
      found.push(dns.caa ? line("warn", t.caa, t.caaFound) : line("ok", t.caa, t.caaOk));
    } else {
      found.push(line("warn", sub ? domainsText[locale].recordOf.replace("{sub}", sub) : t.root, t.noDns));
    }
    setLines(found);
    setConnected(stable ? "ok" : answers ? "warn" : "bad");
    setAttempt(0);
  }

  return (
    <>
      <p>{t.intro.replace("{domain}", name)}</p>
      <button type="button" disabled={attempt > 0} className="btn btn-brand mt-3 cursor-pointer disabled:opacity-60" onClick={run}>{attempt ? t.checking.replace("{n}", String(attempt)).replace("{total}", String(TRIES)) : t.run}</button>
      <div aria-live="polite">
        {connected && (
          <p className={`mt-3 rounded-xl px-4 py-3 text-lg font-bold ${marks[connected][1]}`}>{{ ok: t.connected, warn: t.unstable, bad: t.notConnected }[connected]}</p>
        )}
        <ul className="mt-3 grid gap-3">
          {lines.map((l) => (
            <li key={l.title} className="flex gap-3">
              <span aria-hidden="true" className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full font-bold ${marks[l.state][1]}`}>{marks[l.state][0]}</span>
              <span className="min-w-0"><span className="font-semibold">{l.title}</span><span className="block break-words text-muted">{l.detail}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
