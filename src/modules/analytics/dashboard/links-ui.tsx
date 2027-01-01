"use client";

import { countThisBrowser, useServerNotice } from "./controls";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { siteHost, siteUrl } from "../config";
import { linkBase } from "../shared/link-url";
import { snippets } from "../shared/conversion";
import { aliasesOf, aliasUtmsOf, maxAliases } from "../shared/link-url";
import { flushSync } from "react-dom";
import type { Locale } from "../config";
import { targetUrl, utmFields } from "../shared/link-url";
import type { Health } from "../server/check";
import type { Shortlink } from "../server/shortlinks";
import { removeLink, resetLink, saveLink, toggleLink } from "./actions";
import { ConfirmDialog } from "./confirm-dialog";
import { Icon, SiteIcon, type Glyph } from "./icons";
import { linksText } from "./links-text";
import { CopyButton, QrButton } from "./qr";
import { CountUp } from "./visuals";
import { Help } from "./help";

const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const chip = "cursor-pointer rounded-full border border-navy/20 bg-white px-3 py-1 text-sm transition hover:border-brand aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white";
const action = "cursor-pointer underline underline-offset-4 hover:text-brand";
const tool = "group/act inline-flex cursor-pointer items-center gap-1 rounded-md border border-navy/15 bg-white px-2 py-1 transition hover:border-brand hover:text-brand";

/** Icon that reacts when its button is pointed at, followed by the label. */
const Label = ({ icon, move = "group-hover/act:scale-125", children }: { icon: Glyph; move?: string; children: ReactNode }) => (
  <>
    <span className={`inline-flex transition-transform duration-200 motion-reduce:transition-none ${move}`}><Icon name={icon} /></span>
    {children}
  </>
);

/** What the link is doing now: redirecting, paused by the owner or past its limit. */
function Status({ state, label }: { state: "active" | "paused" | "expired"; label: string }) {
  const look = { active: ["bg-[#006300]/10 text-[#006300]", "start"], paused: ["bg-[#b45309]/10 text-[#b45309]", "pause"], expired: ["bg-brand/10 text-brand", "clock"] }[state] as [string, Glyph];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-semibold ${look[0]}`}>
      {state === "active" ? (
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full rounded-full bg-current opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex size-2 rounded-full bg-current" />
        </span>
      ) : <Icon name={look[1]} className="size-3.5" />}
      {label}
    </span>
  );
}

const stateOf = (link: { enabled: number; expired: boolean }) => (!link.enabled ? "paused" : link.expired ? "expired" : "active");

/** Help bubble. Its parent must be positioned (relative). */
export function Hint({ text }: { text: string }) {
  return (
    <span tabIndex={0} aria-label={text} className="group ml-1 inline-flex size-4 cursor-help items-center justify-center rounded-full border border-muted align-middle text-[10px] font-bold text-muted">
      i
      <span role="tooltip" className="pointer-events-none absolute inset-x-0 top-7 z-30 hidden min-w-56 rounded-md bg-navy p-3 text-left text-sm font-normal normal-case text-white shadow-lg group-hover:block group-focus:block">{text}</span>
    </span>
  );
}

function Field({ id, label, hint, wide, children }: { id: string; label: string; hint: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`relative min-w-0 ${wide ? "md:col-span-2" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <Hint text={hint} />
      {children}
    </div>
  );
}

/** Keeps the click figures current while the tab is in view. */
export function AutoRefresh() {
  const router = useRouter();
  useServerNotice(() => router.refresh());
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), 10_000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}

const sections = ["basic", "params", "mobile", "expiry", "http", "tracking"] as const;

/** Short names proposed from the title or the destination. */
function suggestions(title: string, destination: string) {
  const words = (title || destination.replace(/^https?:\/\/(www\.)?/, "").replace(/\?.*$/, ""))
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && w !== "com");
  return [...new Set([words.slice(0, 2).join("-"), words.slice(-2).join("-"), words.find((w) => w.length > 4) ?? ""])].filter(Boolean).map((w) => w.slice(0, 30));
}

export function LinkForm({ locale, editing, template, folders, tags, cancel, domains }: { domains: string[]; locale: Locale; editing?: Shortlink; template?: Shortlink; folders: string[]; tags: string[]; cancel: string }) {
  const t = linksText[locale];
  const from = editing ?? template;
  const [values, setValues] = useState<Record<string, string>>(() => ({
    destination: from?.destination ?? "", slug: editing?.slug ?? "", title: from?.title ?? "", description: from?.description ?? "", folder: from?.folder ?? "",
    ios: from?.ios ?? "", android: from?.android ?? "",
    expires: from?.expires ?? "", max_clicks: from?.max_clicks ? String(from.max_clicks) : "", fallback: from?.fallback ?? "",
    status: String(from?.status ?? 302),
    ...Object.fromEntries(utmFields.map((f) => [f, from?.[f] ?? ""])),
  }));
  const [domain, setDomain] = useState(from?.domain ?? "");
  const host = domain || siteHost;
  const [section, setSection] = useState<(typeof sections)[number]>("basic");
  const [chosen, setChosen] = useState<string[]>(() => from?.tags.split(",").filter(Boolean) ?? []);
  const [draft, setDraft] = useState("");
  const [newFolder, setNewFolder] = useState(false);
  // Folders typed in this form, offered in the list before the link is saved.
  const [created, setCreated] = useState<string[]>([]);
  const keepFolder = () => {
    const name = values.folder.trim();
    if (name) setCreated((list) => [...new Set([...list, name])]);
    setValues((v) => ({ ...v, folder: name }));
    setNewFolder(false);
  };
  // The row of parameters to put the cursor on once it is drawn.
  const focusRow = useRef<[number, number] | null>(null);
  const [aliases, setAliases] = useState<string[]>(() => (editing ? aliasesOf(editing) : []));
  // The UTM tags of each alias, in the same order, and which ones are open.
  const savedUtms = (name: string) => Object.fromEntries([...new URLSearchParams(editing ? aliasUtmsOf(editing)[name] : "")].map(([key, value]) => [key.slice(4), value]));
  const [aliasTags, setAliasTags] = useState<Record<string, string>[]>(() => (editing ? aliasesOf(editing).map(savedUtms) : []));
  const [tagsOpen, setTagsOpen] = useState<boolean[]>([]);
  // Addresses already in use that saving would switch off, and whether the person accepted that.
  const [lost, setLost] = useState<string[]>([]);
  const accepted = useRef(false);
  const warning = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // A saved alias is asked about as soon as its × is pressed; saving does not ask about it again.
  const [removing, setRemoving] = useState({ index: 0, name: "" });
  const [removed, setRemoved] = useState<string[]>([]);
  const removal = useRef<HTMLDialogElement>(null);
  const dropAlias = (index: number) => {
    const without = <T,>(list: T[]) => list.filter((_, i) => i !== index);
    setAliases(without);
    setAliasTags(without);
    setTagsOpen(without);
  };
  const askToDrop = (index: number) => {
    const name = aliases[index].trim().toLowerCase();
    if (!editing || !aliasesOf(editing).includes(name)) return dropAlias(index);
    setRemoving({ index, name });
    removal.current?.showModal();
  };
  const addAlias = () => setAliases((list) => (list.length < maxAliases ? [...list, ""] : list));
  const goOn = (keep: boolean) => {
    if (keep) flushSync(() => {
      const filled = aliases.flatMap((alias, i) => (alias.trim() ? [i] : []));
      setAliases([...filled.map((i) => aliases[i]), ...lost]);
      setAliasTags([...filled.map((i) => aliasTags[i] ?? {}), ...lost.map(savedUtms)]);
      setTagsOpen([]);
    });
    accepted.current = true;
    warning.current?.close();
    formRef.current?.requestSubmit();
  };
  const [track, setTrack] = useState(Boolean(from?.track));
  const [enabled, setEnabled] = useState(from ? Boolean(from.enabled) : true);
  const [rows, setRows] = useState<[string, string][]>(() => [...new URLSearchParams(from?.params ?? "")]);
  const [sample, setSample] = useState("");
  const params = new URLSearchParams(rows.filter(([key]) => key.trim())).toString();

  const bind = (name: string) => ({
    id: `link-${name}`, name, value: values[name], className: field,
    onChange: (event: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: event.target.value })),
  });
  const text = (name: string, label: string, hint: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field key={name} id={`link-${name}`} label={label} hint={hint}><input maxLength={1000} {...bind(name)} {...extra} /></Field>
  );

  // The destination's own title, offered once the address looks complete.
  const [found, setFound] = useState({ of: "", title: "" });
  const address = /^(https?:\/\/[^\s/]+\.[^\s/]{2,}|\/)\S*$/i.test(values.destination.trim()) ? values.destination.trim() : "";
  useEffect(() => {
    if (!address) return;
    const stop = new AbortController();
    const wait = setTimeout(() => {
      fetch(`/dashboard/title/?url=${encodeURIComponent(address)}`, { signal: stop.signal, cache: "no-store" })
        .then((response) => (response.ok ? response.json() : Promise.reject()))
        .then(({ title }: { title: string }) => setFound({ of: address, title }))
        .catch(() => !stop.signal.aborted && setFound({ of: address, title: "" }));
    }, 700);
    return () => {
      clearTimeout(wait);
      stop.abort();
    };
  }, [address]);
  const suggested = found.of === address ? found.title : "";

  let preview = "";
  try {
    if (values.destination) preview = targetUrl({ ...values, params } as never, "", sample);
  } catch {
    // Still being typed.
  }
  const addTag = (value: string) => {
    const tag = value.trim().toLowerCase();
    if (tag) setChosen((list) => [...new Set([...list, tag])]);
    setDraft("");
  };
  const set = (name: string, value: string) => setValues((v) => ({ ...v, [name]: value }));
  const panel = (name: (typeof sections)[number]) => `${section === name ? "rise grid grid-cols-1" : "hidden"} gap-4 md:col-span-2 md:grid-cols-2`;

  return (
    <form ref={formRef} action={saveLink} className="mt-3 grid grid-cols-1 gap-4 text-base md:grid-cols-2"
      onSubmit={(event) => {
        if (accepted.current) {
          accepted.current = false;
          return;
        }
        if (!editing) return;
        const kept = [values.slug.trim() || editing.slug, ...aliases].map((name) => name.trim().toLowerCase());
        const gone = [editing.slug, ...aliasesOf(editing)].filter((name) => !kept.includes(name) && !removed.includes(name));
        if (!gone.length) return;
        event.preventDefault();
        setLost(gone);
        warning.current?.showModal();
      }}
      onInvalidCapture={() => setSection("basic")}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          event.currentTarget.requestSubmit();
        }
      }}>
      {editing && <input type="hidden" name="existing" value={editing.slug} />}
      <input type="hidden" name="params" value={params} />
      <input type="hidden" name="tags" value={[...chosen, draft].filter(Boolean).join(",")} />
      <div role="tablist" className="flex flex-wrap gap-2 md:col-span-2">
        {sections.map((name) => (
          <span key={name} className="relative">
            <button type="button" role="tab" aria-selected={section === name} title={t.sectionHelp[name]} onClick={() => setSection(name)}
              className={`${chip} aria-selected:border-navy aria-selected:bg-navy aria-selected:text-white`}>{t.sections[name]}</button>
          </span>
        ))}
      </div>

      <div className={panel("basic")}>
        {domains.length > 0 && (
          <Field id="link-domain" label={t.domain} hint={t.help.domain} wide>
            <select id="link-domain" name="domain" className={field} value={domain} onChange={(event) => setDomain(event.target.value)}>
              <option value="">{siteHost}</option>
              {domains.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </Field>
        )}
        <Field id="link-slug" label={t.slug} hint={t.help.slug} wide>
          <span className="mt-1 flex items-stretch overflow-hidden rounded-md border-2 border-navy/20 bg-white focus-within:border-brand">
            <span className="flex items-center border-r border-navy/20 bg-mist px-3 text-muted">{host}/</span>
            <input {...bind("slug")} className="min-w-0 flex-1 px-3 py-2 outline-none " placeholder="oferta" maxLength={64} />
          </span>
          {aliases.map((alias, index) => {
            const tags = aliasTags[index] ?? {};
            const used = utmFields.filter((f) => tags[f]?.trim());
            const own = new URLSearchParams(used.map((f) => [`utm_${f}`, tags[f].trim()])).toString();
            let arrives = "";
            try {
              if (tagsOpen[index] && values.destination) arrives = targetUrl({ ...values, params } as never, "", sample, own);
            } catch {
              // Still being typed.
            }
            return (
            <span key={index} className="block">
            <span className="rise mt-2 flex items-stretch overflow-hidden rounded-md border-2 border-[#6d28d9]/40 bg-white focus-within:border-[#6d28d9]">
              <span className="flex items-center bg-[#6d28d9] px-3 text-sm font-semibold text-white">alias</span>
              <span className="flex items-center border-r border-navy/20 bg-mist px-3 text-muted max-sm:hidden">{host}/</span>
              <input name="alias" value={alias} autoFocus={!alias} maxLength={64} aria-label={`Alias ${index + 1}`} className="min-w-0 flex-1 px-3 py-2 outline-none"
                onChange={(event) => setAliases((list) => list.map((old, i) => (i === index ? event.target.value : old)))}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  if (alias.trim()) addAlias();
                }} />
              <button type="button" title={t.help.aliasUtm} aria-expanded={Boolean(tagsOpen[index])} className="cursor-pointer border-l border-navy/20 px-3 text-sm font-semibold text-[#6d28d9] aria-expanded:bg-mist"
                onClick={() => setTagsOpen((list) => { const next = [...list]; next[index] = !next[index]; return next; })}>UTM{used.length > 0 && ` (${used.length})`}</button>
              <button type="button" title={t.removeAlias} aria-label={t.removeAlias} className="cursor-pointer px-3 text-xl text-muted hover:text-brand" onClick={() => askToDrop(index)}>×</button>
            </span>
            {/* Always in the form, so that each alias keeps its own tags when saving. */}
            <span hidden={!tagsOpen[index]} className="mt-1 block rounded-md border border-[#6d28d9]/30 bg-mist/50 p-3">
              <span className="block text-sm text-muted">{t.help.aliasUtm}</span>
              <span className="mt-2 grid gap-2 sm:grid-cols-2">
                {utmFields.map((f) => (
                  <div key={f} className="text-sm font-semibold">
                    <label htmlFor={`alias-${index}-${f}`}>{`utm_${f}`}</label><Help topic={`utm_${f}`} locale={locale} />
                    <input id={`alias-${index}-${f}`} name={`alias_utm_${f}`} className={field} maxLength={100} value={tags[f] ?? ""} placeholder={values[f]}
                      onChange={(event) => setAliasTags((list) => { const next = [...list]; next[index] = { ...next[index], [f]: event.target.value }; return next; })}
                      onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
                  </div>
                ))}
              </span>
              {arrives && <span className="mt-2 block break-all text-sm text-muted">{t.preview}: {arrives}</span>}
            </span>
            </span>
            );
          })}
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={chip} title={t.help.alias} disabled={aliases.length >= maxAliases} onClick={addAlias}>+ Alias</button>
          </span>
          {!editing && (
            <span className="mt-2 flex flex-wrap gap-2">
              {suggestions(values.title, values.destination).map((word) => <button type="button" key={word} className={chip} onClick={() => set("slug", word)}>{word}</button>)}
              <button type="button" className={chip} title={t.random} onClick={() => set("slug", Math.random().toString(36).slice(2, 8))}>↻ {t.random}</button>
            </span>
          )}
        </Field>
                <Field id="link-destination" label={t.destination} hint={t.help.destination} wide>
          <span className="flex items-center gap-2">
            <input required maxLength={1000} {...bind("destination")} />
            {preview && <a href={preview} target="_blank" rel="noreferrer" title={t.open} aria-label={t.open} className="text-xl hover:text-brand">↗</a>}
          </span>
        </Field>
        <Field id="link-title" label={t.name} hint={t.help.title} wide>
          <input maxLength={150} {...bind("title")} />
          <span aria-live="polite" className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            {address && found.of !== address && t.seekingTitle}
            {suggested && suggested !== values.title && (
              <>{t.suggestedTitle}<button type="button" className={`${chip} text-left text-navy`} onClick={() => set("title", suggested)}>{suggested}</button></>
            )}
          </span>
        </Field>
        <Field id="link-description" label={t.description} hint={t.help.description} wide>
          <textarea {...bind("description")} rows={2} maxLength={500} />
        </Field>
        <Field id="link-tags" label={t.tags} hint={t.help.tags}>
          <span className="mt-1 flex flex-wrap items-center gap-2 rounded-md border-2 border-navy/20 bg-white px-2 py-1 focus-within:border-brand">
            {chosen.map((tag) => (
              <button type="button" key={tag} className={chip} title={t.removeTag} onClick={() => setChosen(chosen.filter((x) => x !== tag))}>{tag} ✕</button>
            ))}
            <input id="link-tags" className="min-w-24 flex-1 py-1 outline-none" maxLength={30} value={draft}
              onChange={(event) => {
                const parts = event.target.value.split(",");
                const rest = parts.pop() ?? "";
                parts.forEach(addTag);
                setDraft(rest);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag(draft);
                }
              }} />
          </span>
          <span className="text-sm text-muted">{t.tagHow}</span>
          <span className="mt-1 flex flex-wrap gap-2">
            {tags.filter((tag) => !chosen.includes(tag)).map((tag) => <button type="button" key={tag} className={chip} onClick={() => addTag(tag)}>+ {tag}</button>)}
          </span>
        </Field>
        <Field id="link-folder" label={t.folder} hint={t.help.folder}>
          <select id="link-folder" className={field} value={newFolder ? "+" : values.folder}
            onChange={(event) => {
              setNewFolder(event.target.value === "+");
              set("folder", event.target.value === "+" ? "" : event.target.value);
            }}>
            <option value="">{t.noFolder}</option>
            {[...new Set([...folders, ...created, ...(newFolder || !values.folder ? [] : [values.folder])])].map((f) => <option key={f} value={f}>📁 {f}</option>)}
            <option value="+">+ {t.newFolder}</option>
          </select>
          {newFolder && <input className={field} autoFocus maxLength={80} placeholder={t.newFolder} aria-label={t.newFolder} value={values.folder} onChange={(event) => set("folder", event.target.value)} onBlur={keepFolder}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              // Enter keeps the folder; it must not save the whole link.
              event.preventDefault();
              keepFolder();
            }} />}
          <input type="hidden" name="folder" value={values.folder} />
        </Field>
      </div>

      <div className={panel("params")}>
      <fieldset className="relative min-w-0 md:col-span-2">
        <legend>{t.params}<Hint text={t.help.params} /></legend>
        {rows.map((row, index) => (
          <div key={index} className="mt-1 flex items-center gap-2">
            {[0, 1].map((part) => (
              <input key={part} className={`${field} min-w-0`} maxLength={200} value={row[part]} aria-label={part ? t.value : t.key} placeholder={part ? t.value : t.key}
                ref={(input) => {
                  if (input && focusRow.current?.[0] === index && focusRow.current[1] === part) {
                    input.focus();
                    focusRow.current = null;
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  if (!row[0].trim()) return;
                  // From the name to its value; from the value to a new parameter below.
                  if (part === 0 && !row[1]) return event.currentTarget.parentElement?.querySelectorAll("input")[1].focus();
                  focusRow.current = [index + 1, 0];
                  setRows([...rows.slice(0, index + 1), ["", ""], ...rows.slice(index + 1)]);
                }}
                onChange={(event) => setRows(rows.map((r, i) => (i === index ? (part ? [r[0], event.target.value] : [event.target.value, r[1]]) : r)))} />
            ))}
            <button type="button" className={action} title={t.removeParam} aria-label={t.removeParam} onClick={() => setRows(rows.filter((_, i) => i !== index))}>✕</button>
          </div>
        ))}
        <button type="button" className={`mt-2 ${chip}`} onClick={() => {
          focusRow.current = [rows.length, 0];
          setRows([...rows, ["", ""]]);
        }}>+ {t.addParam}</button>
      </fieldset>

      <p className="relative font-semibold md:col-span-2">{t.utm}<Hint text={t.help.utm} /></p>
      {utmFields.map((f) => text(f, `utm_${f}`, t.help[f], { maxLength: 100 }))}
      </div>

      <div className={panel("mobile")}>
        {text("ios", t.ios, t.help.ios)}
        {text("android", t.android, t.help.android)}
      </div>

      <div className={panel("expiry")}>
        {text("expires", t.expires, t.help.expires, { type: "date" })}
        {text("max_clicks", t.maxClicks, t.help.maxClicks, { type: "number", min: 1 })}
        {text("fallback", t.fallback, t.help.fallback)}
      </div>

      <div className={panel("http")}>
        <Field id="link-status" label={t.status} hint={t.help.status}>
          <select {...bind("status")}>{[302, 301, 307].map((s) => <option key={s} value={s}>{s} · {(t.types as Record<string, string>)[s]}</option>)}</select>
        </Field>
      </div>

      <div className={panel("tracking")}>
        <div className="relative md:col-span-2">
          <label><input type="checkbox" name="track" checked={track} onChange={(event) => setTrack(event.target.checked)} className="mr-2" />{t.track}</label>
          <Hint text={t.help.track} />
        </div>
        {track && (
          <div className="rise grid min-w-0 gap-3 md:col-span-2">
            <p className="text-sm text-muted">{t.trackIntro}</p>
            {(Object.keys(snippets) as (keyof typeof snippets)[]).map((name) => (
              <div key={name} className="min-w-0">
                <p className="text-sm font-semibold">{t.snippets[name][0]}</p>
                <p className="text-sm text-muted">{t.snippets[name][1]}</p>
                <div className="mt-1 flex items-start gap-2">
                  <code className="min-w-0 flex-1 break-all rounded-md bg-mist p-2 text-xs">{snippets[name]}</code>
                  <span className="shrink-0 text-sm"><CopyButton value={snippets[name]} label={<><Icon name="copy" /><span className="sr-only">{t.copy}</span></>} done={<><Icon name="check" className="size-4 text-[#006300]" /><span className="sr-only">{t.copied}</span></>} /></span>
                </div>
              </div>
            ))}
            <p className="text-sm text-muted">{t.trackNote}</p>
          </div>
        )}
      </div>

      <div className="rise rounded-xl bg-mist p-3 md:col-span-2">
        <Field id="link-sample" label={t.sample} hint={t.help.sample}>
          <input id="link-sample" className={field} value={sample} placeholder="fbclid=abc123" onChange={(event) => setSample(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && event.preventDefault()} />
        </Field>
        <p className="relative mt-2 text-sm font-semibold">{t.preview}<Hint text={t.help.preview} /></p>
        <p className="break-all text-sm" aria-live="polite">{preview || "—"}</p>
      </div>

      <div className="relative md:col-span-2">
        <label><input type="checkbox" name="enabled" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="mr-2" />{t.enabled}</label>
        <Hint text={t.help.enabled} />
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" title="Ctrl+S" className="btn btn-brand cursor-pointer">{t.save} <kbd className="ml-1 font-sans text-xs opacity-80">Ctrl+S</kbd></button>
        {(editing || template) && <a href={cancel} className={action}>{t.cancel}</a>}
      </div>
      {editing && (
        <ConfirmDialog ref={removal} icon="trash" question={t.confirmRemoveAlias.replace("{address}", `/${removing.name}`)} cancel={t.cancel}>
          <button type="button" className="btn btn-brand cursor-pointer" onClick={() => {
            setRemoved((list) => [...list, removing.name]);
            dropAlias(removing.index);
            removal.current?.close();
          }}>{t.removeAlias}</button>
        </ConfirmDialog>
      )}
      {editing && (
        <ConfirmDialog ref={warning} icon="edit" question={t.confirmRename.replace("{addresses}", lost.map((name) => `/${name}`).join(", "))} cancel={t.cancel}>
          <button type="button" className="cursor-pointer rounded-md border-2 border-brand px-4 py-2 font-semibold text-brand hover:bg-brand/10" onClick={() => goOn(false)}>{t.changeAnyway}</button>
          <button type="button" className="btn btn-brand cursor-pointer" onClick={() => goOn(true)}>{t.keepAlias}</button>
        </ConfirmDialog>
      )}
    </form>
  );
}

/** A form that asks in a popup before it is sent. */
function Confirm({ action: run, fields, trigger, question, confirm, cancel, title, className, onConfirm, icon }: {
  icon: Glyph;
  action: (form: FormData) => Promise<void>; fields: Record<string, string>; trigger: ReactNode; question: string; confirm: string; cancel: string; title: string; className: string; onConfirm?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" title={title} className={className} onClick={() => dialog.current?.showModal()}>{trigger}</button>
      <ConfirmDialog ref={dialog} icon={icon} question={question} cancel={cancel}>
        <form action={run} onSubmit={() => {
          onConfirm?.();
          dialog.current?.close();
        }}>
          {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          <button type="submit" className="btn btn-brand cursor-pointer">{confirm}</button>
        </form>
      </ConfirmDialog>
    </>
  );
}

export type LinkItem = Shortlink & { clicks: number; expired: boolean; space: string; target: string };

const square = "group/act inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-navy/15 bg-white transition hover:border-brand hover:text-brand";

/** Marks the visit about to be made as a test: for a minute, this browser's opening of the link is not counted. */
function skipNextClick(slug: string) {
  document.cookie = `skip=1; path=/${slug}; max-age=60; samesite=lax`;
}

/** Whether the destination answers, asked again every time the list is opened. */
function Destination({ slug, target, open, locale }: { slug: string; target: string; open: boolean; locale: Locale }) {
  const t = linksText[locale];
  const [result, setResult] = useState<{ health: Health; status?: number } | null>(null);
  useEffect(() => {
    if (!open) return;
    const stop = new AbortController();
    setResult(null);
    fetch(`/dashboard/check/?slug=${encodeURIComponent(slug)}`, { signal: stop.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setResult)
      .catch(() => !stop.signal.aborted && setResult({ health: "unverified" }));
    return () => stop.abort();
  }, [open, slug, target]);

  const looks: Record<Health, [string, Glyph]> = {
    online: ["bg-[#006300]/10 text-[#006300]", "check"], unverified: ["bg-[#fab219]/20 text-[#8a4b00]", "warning"],
    missing: ["bg-brand/10 text-brand", "search"], error: ["bg-brand/10 text-brand", "server"], offline: ["bg-brand/10 text-brand", "clock"],
  };
  const [look, icon] = result ? looks[result.health] : ["bg-mist text-muted", "refresh" as Glyph];
  return (
    <span role="status" tabIndex={0} title={result ? t.healthHelp[result.health] : t.help.health} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-semibold ${look}`}>
      <span className={`inline-flex ${result ? "rise" : "motion-safe:animate-spin"}`}><Icon name={icon} className="size-3.5" /></span>
      {result ? t.health[result.health] : t.health.checking}
      {result?.status && result.health !== "online" ? ` (${result.status})` : ""}
    </span>
  );
}

/** One line; "See more" appears only when the text does not fit in it. */
function Description({ text, more, less }: { text: string; more: string; less: string }) {
  const line = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const element = line.current;
    if (!element || open) return;
    const measure = () => setCut(element.scrollWidth > element.clientWidth || text.includes("\n"));
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => watch.disconnect();
  }, [text, open]);
  return (
    <p className="mt-1 flex items-baseline gap-2 text-xs text-muted">
      <span ref={line} className={`min-w-0 ${open ? "whitespace-pre-line break-words" : "truncate"}`}>{text}</span>
      {(cut || open) && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="shrink-0 cursor-pointer font-semibold underline underline-offset-4 hover:text-brand">{open ? less : more}</button>}
    </p>
  );
}

export function LinkList({ locale, links, base, open, selected, canEdit }: { locale: Locale; links: LinkItem[]; base: string; open: boolean; selected?: string; canEdit: boolean }) {
  const t = linksText[locale];
  const router = useRouter();
  const statsOf = (slug: string) => `${base}&link=${slug}#link-stats`;
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("");
  const [tag, setTag] = useState("");
  const [order, setOrder] = useState("new");
  const tagsOf = (link: LinkItem) => link.tags.split(",").filter(Boolean);
  const folders = [...new Set(links.map((l) => l.folder).filter(Boolean))].sort();
  const tags = [...new Set(links.flatMap(tagsOf))].sort();
  // A folder or tag that no longer exists must not hide everything.
  const inFolder = folders.includes(folder) ? folder : "";
  const withTag = tags.includes(tag) ? tag : "";
  const needle = search.trim().toLowerCase();
  const shown = links
    .filter((l) => (!inFolder || l.folder === inFolder) && (!withTag || tagsOf(l).includes(withTag))
      && (!needle || `${l.slug} ${l.aliases} ${l.title} ${l.description ?? ""} ${l.destination} ${l.folder} ${l.tags}`.toLowerCase().includes(needle)))
    .sort((a, b) => (order === "clicks" ? b.clicks - a.clicks : order === "name" ? a.slug.localeCompare(b.slug) : b.created_at.localeCompare(a.created_at)));
  const pick = (label: string, value: string, active: string, set: (v: string) => void, count: number) => (
    <button type="button" key={value} className={chip} aria-pressed={value === active} onClick={() => set(value === active ? "" : value)}>{label} <span className="opacity-60">{count}</span></button>
  );

  return (
    <section className="mt-4">
      <div className="grid gap-3 text-base md:grid-cols-[1fr_auto]">
        <div className="relative">
          <label htmlFor="link-search">{t.search}</label><Hint text={t.help.search} />
          <input id="link-search" type="search" className={field} value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="relative">
          <label htmlFor="link-order">{t.sort}</label><Hint text={t.help.sort} />
          <select id="link-order" className={field} value={order} onChange={(event) => setOrder(event.target.value)}>
            {Object.entries(t.orders).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      {folders.length > 0 && (
        <div className="relative mt-3 flex flex-wrap items-center gap-2 text-base">
          <span>{t.folders}<Hint text={t.help.folders} /></span>
          {folders.map((f) => pick(`📁 ${f}`, f, inFolder, setFolder, links.filter((l) => l.folder === f).length))}
        </div>
      )}
      {tags.length > 0 && (
        <div className="relative mt-2 flex flex-wrap items-center gap-2 text-base">
          <span>{t.tags}<Hint text={t.help.tagFilter} /></span>
          {tags.map((value) => pick(`# ${value}`, value, withTag, setTag, links.filter((l) => tagsOf(l).includes(value)).length))}
        </div>
      )}

      <ul className="mt-4 grid grid-cols-1 gap-3">
        {shown.map((link) => {
          const short = `${linkBase(link.domain)}/${link.slug}`;
          return (
            <li key={link.slug} aria-current={link.slug === selected ? "true" : undefined}
              onClick={(event) => !(event.target as Element).closest("a,button,input,select,label,form,dialog,details") && router.push(statsOf(link.slug))}
              className="rise flex cursor-pointer flex-wrap items-start gap-4 rounded-2xl border border-navy/10 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-md aria-[current=true]:border-brand aria-[current=true]:ring-2 aria-[current=true]:ring-brand/30">
              <div className="min-w-0 flex-1">
                {/* One line: the title gives up room (cut with …) so the badges stay beside it. Small screens wrap. */}
                <p className="flex flex-wrap items-center gap-2 md:flex-nowrap">
                  <span className="flex shrink-0"><SiteIcon url={link.target} /></span>
                  <Link href={statsOf(link.slug)} prefetch={false} title={t.help.stats} className="max-w-full truncate md:max-w-64 md:shrink-0 text-xl font-semibold underline-offset-4 hover:text-brand hover:underline">/{link.slug}</Link>
                  <span title={t.help.copy} className="shrink-0 text-sm">
                    <CopyButton value={short} label={<><Icon name="copy" /><span className="sr-only">{t.copy}</span></>} done={<><Icon name="check" className="size-4 text-[#006300]" /><span className="sr-only">{t.copied}</span></>} />
                  </span>
                  <a href={stateOf(link) === "active" ? `${siteUrl}/${link.slug}` : link.target} target="_blank" rel="noopener noreferrer" title={t.help.test} aria-label={t.help.test} className={`shrink-0 ${square}`}
                    onClick={() => skipNextClick(link.slug)} onAuxClick={() => skipNextClick(link.slug)} onContextMenu={() => skipNextClick(link.slug)}>
                    <Label icon="direct" move="group-hover/act:-translate-y-0.5 group-hover/act:translate-x-0.5">{null}</Label>
                  </a>
                  {link.title && <span title={link.title} className="min-w-0 truncate text-muted max-md:basis-full">· {link.title}</span>}
                  <span className="flex flex-wrap items-center gap-2 md:shrink-0 md:flex-nowrap md:whitespace-nowrap">
                    <Status state={stateOf(link)} label={t[stateOf(link)]} />
                    <Destination slug={link.slug} target={link.target} open={open} locale={locale} />
                  </span>
                </p>
                {link.description && <Description text={link.description} more={t.seeMore} less={t.seeLess} />}
                <p className="break-all text-sm text-muted">→ {link.target}</p>
                {link.aliases && (
                  <details className="mt-1 cursor-default text-sm">
                    <summary className="w-fit cursor-pointer font-semibold text-[#6d28d9]">Alias ({aliasesOf(link).length})</summary>
                    <ul className="mt-1 grid gap-1">
                      {aliasesOf(link).map((alias) => (
                        <li key={alias} className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#6d28d9] px-2 text-xs font-semibold text-white">alias</span>
                          <span className="break-all font-semibold">/{alias}</span>
                          <Link href={`${base}&link=${link.slug}&alias=${alias}#link-stats`} prefetch={false} className="font-semibold underline underline-offset-4">{t.stats}</Link>
                          {aliasUtmsOf(link)[alias] && <span className="break-all text-muted">{[...new URLSearchParams(aliasUtmsOf(link)[alias])].map(([key, value]) => `${key}=${value}`).join(" · ")}</span>}
                          <CopyButton value={`${linkBase(link.domain)}/${alias}`} label={<><Icon name="copy" /><span className="sr-only">{t.copy}</span></>} done={<><Icon name="check" className="size-4 text-[#006300]" /><span className="sr-only">{t.copied}</span></>} />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <p className="mt-2 flex flex-wrap gap-2">
                  {link.domain && <span className="rounded-full border border-navy/20 px-3 py-1 text-sm">🌐 {link.domain}</span>}
                  {link.space && <span className="rounded-full bg-navy px-3 py-1 text-sm text-white">{link.space}</span>}
                  {link.folder && <button type="button" title={t.help.folders} className={chip} onClick={() => setFolder(link.folder)}>📁 {link.folder}</button>}
                  {tagsOf(link).map((value) => <button type="button" key={value} title={t.help.tagFilter} className={chip} onClick={() => setTag(value)}># {value}</button>)}
                </p>
                <div className="mt-2 flex flex-wrap items-start gap-4 text-sm">
                  <span title={t.help.qr}><QrButton value={short} name={link.slug} label={<Label icon="qr">{t.qr}</Label>} download={t.download} /></span>
                  <Link title={t.help.stats} href={statsOf(link.slug)} prefetch={false} className={tool}><Label icon="chart">{t.stats}</Label></Link>
                  {canEdit && <>
                  <a title={t.help.editLink} href={`${base}&edit=${link.slug}`} className={tool}><Label icon="edit" move="group-hover/act:-rotate-12">{t.editShort}</Label></a>
                  <a title={t.help.duplicate} href={`${base}&copy=${link.slug}`} className={tool}><Label icon="duplicate">{t.duplicate}</Label></a>
                  </>}
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-semibold tabular-nums"><CountUp value={link.clicks} /></p>
                <p className="text-sm text-muted">{t.clicks}</p>
                {canEdit && <div className="mt-2 flex flex-col items-end gap-2 text-sm">
                  {link.enabled ? (
                    <Confirm icon="pause" action={toggleLink} fields={{ slug: link.slug, enabled: "0" }} title={t.help.pause} className={tool} trigger={<Label icon="pause">{t.pause}</Label>}
                      question={t.confirmPause.replace("{slug}", link.slug)} confirm={t.pause} cancel={t.cancel} />
                  ) : (
                    <form action={toggleLink}>
                      <input type="hidden" name="slug" value={link.slug} />
                      <input type="hidden" name="enabled" value="1" />
                      <button type="submit" title={t.help.resume} className={tool}><Label icon="start" move="group-hover/act:translate-x-0.5">{t.resume}</Label></button>
                    </form>
                  )}
                  <Confirm icon="refresh" action={resetLink} onConfirm={countThisBrowser} fields={{ slug: link.slug }} title={t.help.reset} className={tool} trigger={<Label icon="refresh" move="group-hover/act:rotate-180">{t.reset}</Label>}
                    question={t.confirmReset.replace("{slug}", link.slug)} confirm={t.reset} cancel={t.cancel} />
                  <Confirm icon="trash" action={removeLink} fields={{ slug: link.slug }} title={t.help.remove} className={`${tool} text-brand`} trigger={<Label icon="trash" move="group-hover/act:-rotate-12">{t.remove}</Label>}
                    question={t.confirm.replace("{slug}", link.slug)} confirm={t.remove} cancel={t.cancel} />
                </div>}
              </div>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && <p className="mt-2 text-muted">{links.length ? t.noMatch : t.empty}</p>}
    </section>
  );
}

/** The collapsed list of links and, on request, the form to create or change one. */
export function LinkManager({ domains, locale, links, base, editing, template, folders, tags, failed, selected, canEdit, children }: {
  children: ReactNode; domains: string[];
  locale: Locale; links: LinkItem[]; base: string; editing?: Shortlink; template?: Shortlink; folders: string[]; tags: string[]; failed: boolean; selected?: string; canEdit: boolean;
}) {
  const t = linksText[locale];
  const [listOpen, setListOpen] = useState(false);
  const asked = Boolean(editing || template || failed);
  const [formOpen, setFormOpen] = useState(asked);
  // Saving or deleting changes what was being worked on: the form closes again.
  const subject = `${editing?.slug ?? ""}|${template?.slug ?? ""}|${links.length}`;
  const [seen, setSeen] = useState(subject);
  if (seen !== subject) {
    setSeen(subject);
    setFormOpen(asked);
  }
  const bar = "flex w-full cursor-pointer flex-wrap items-center gap-3 rounded-2xl border border-navy/10 bg-white p-4 text-left shadow-sm transition hover:border-brand hover:shadow-md";

  return (
    <>
      {/* While a link is being written, only its form is shown. */}
      <div className="mt-4" hidden={canEdit && formOpen}>
        <button type="button" className={bar} aria-expanded={listOpen} aria-controls="link-list" title={t.help.list} onClick={() => setListOpen(!listOpen)}>
          <span className={`inline-flex transition-transform duration-200 motion-reduce:transition-none ${listOpen ? "rotate-90" : ""}`}><Icon name="chevron" className="size-5" /></span>
          <span className="inline-flex items-center gap-2 text-2xl font-bold"><Icon name="link" className="size-5 text-brand" />{t.title} ({links.length})</span>
          <span className="ml-auto flex flex-wrap gap-2">
            {(["active", "paused", "expired"] as const).map((state) => {
              const count = links.filter((link) => stateOf(link) === state).length;
              return count ? <Status key={state} state={state} label={`${count} · ${t[state]}`} /> : null;
            })}
          </span>
        </button>
        <div id="link-list" hidden={!listOpen}><LinkList locale={locale} links={links} base={base} open={listOpen} selected={selected} canEdit={canEdit} /></div>
      </div>

      {canEdit && <button type="button" className="btn btn-brand group/act mt-4 cursor-pointer" aria-expanded={formOpen} aria-controls="link-form" onClick={() => setFormOpen(!formOpen)}>
        <span className={`inline-flex transition-transform duration-200 motion-reduce:transition-none ${formOpen ? "rotate-45" : "group-hover/act:rotate-90"}`}><Icon name="plus" className="size-5" /></span>
        {formOpen ? t.close : t.createLink}
      </button>}
      {canEdit && formOpen && (
        <section id="link-form" className="rise relative mt-3 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-2xl font-bold"><Icon name={editing ? "edit" : "plus"} className="size-5 text-brand" />{editing ? `${t.edit} /${editing.slug}` : t.create}<Help topic="linkForm" locale={locale} /></h2>
          <LinkForm domains={domains} key={subject} template={template} locale={locale} editing={editing} cancel={base} folders={folders} tags={tags} />
        </section>
      )}
      {!(canEdit && formOpen) && children}
    </>
  );
}
