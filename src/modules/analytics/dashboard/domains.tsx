"use client";
// The interactive parts of the domains section: adding, removing and checking a connection.
import { useRef, useState } from "react";
import { siteHost, type Locale } from "../config";
import { dropDomain, saveDomain } from "./actions";
import { ConfirmDialog } from "./confirm-dialog";
import { checkDns } from "./domain-actions";
import { domainsText } from "./domains-text";

const plain = "cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-2 hover:border-brand hover:text-brand";

export function AddDomain({ locale }: { locale: Locale }) {
  const t = domainsText[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn btn-brand cursor-pointer" onClick={() => dialog.current?.showModal()}>+ {t.add}</button>
      <dialog ref={dialog} aria-label={t.add} className="rise m-auto w-[min(28rem,90vw)] rounded-2xl border border-navy/10 bg-white p-6 text-left text-navy shadow-2xl backdrop:bg-navy/60">
        <form action={saveDomain}>
          <h3 className="text-2xl font-bold">{t.add}</h3>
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

export function RemoveDomain({ locale, name }: { locale: Locale; name: string }) {
  const t = domainsText[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={`${plain} text-brand`} onClick={() => dialog.current?.showModal()}>{t.remove}</button>
      <ConfirmDialog ref={dialog} icon="trash" question={t.question.replace("{name}", name)} cancel={t.cancel}>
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

/** Opens the domain from this browser, as a visitor would, and asks who answers. */
async function reach(host: string) {
  try {
    const response = await fetch(`https://${host}/api/domain-check/`, { cache: "no-store", signal: AbortSignal.timeout(12_000) });
    const body = (await response.json()) as { app?: string; domain?: string };
    return body.app === siteHost ? { here: true, domain: body.domain ?? "" } : { here: false, domain: "" };
  } catch {
    return null;
  }
}

export function ConnectionCheck({ locale, name, sub }: { locale: Locale; name: string; /** Empty when the name is not a subdomain. */ sub: string }) {
  const t = domainsText[locale].check;
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [connected, setConnected] = useState<boolean>();

  async function run() {
    // A subdomain is a single record: there is no "www" of it to look at.
    setBusy(true);
    setLines([]);
    setConnected(undefined);
    const [dns, root, www] = await Promise.all([checkDns(name).catch(() => null), reach(name), sub ? null : reach(`www.${name}`)]);
    const answers = Boolean(root?.here) && root?.domain === name;
    const line = (state: State, title: string, detail: string): Line => ({ state, title, detail: detail.replaceAll("{domain}", name) });
    const found: Line[] = [
      answers ? line("ok", t.https, t.httpsOk)
        : root?.here ? line("bad", t.https, t.httpsName)
        : root ? line("bad", t.https, t.httpsOther)
        : line("bad", t.https, t.httpsNone),
    ];
    if (dns) {
      const root = [sub ? domainsText[locale].recordOf.replace("{sub}", sub) : t.root, dns.root, true] as const;
      for (const [title, records, main] of sub ? [root] : [root, [t.www, dns.www, false] as const]) {
        const values = records.a.join(", ");
        const matches = records.a.some((ip) => dns.site.a.includes(ip));
        const reached = main ? answers : Boolean(www?.here);
        found.push(
          !records.a.length ? line(main ? "bad" : "warn", title, t.noRecord.replace("{ip}", dns.ip.join(", ")))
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
    setConnected(answers);
    setBusy(false);
  }

  return (
    <>
      <p>{t.intro.replace("{domain}", name)}</p>
      <button type="button" disabled={busy} className="btn btn-brand mt-3 cursor-pointer disabled:opacity-60" onClick={run}>{busy ? t.checking : t.run}</button>
      <div aria-live="polite">
        {connected !== undefined && (
          <p className={`mt-3 rounded-xl px-4 py-3 text-lg font-bold ${connected ? marks.ok[1] : marks.bad[1]}`}>{connected ? t.connected : t.notConnected}</p>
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
