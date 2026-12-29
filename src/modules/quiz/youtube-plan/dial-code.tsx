"use client";
// The country code of a phone number: typed as digits, or picked by flag, name or code.
import { useEffect, useId, useState } from "react";
import type { Locale } from "../config";
import { translator } from "./content";

// Country (ISO 3166) and telephone code.
const codes = "AD376 AE971 AF93 AG1 AI1 AL355 AM374 AO244 AR54 AS1 AT43 AU61 AW297 AZ994 BA387 BB1 BD880 BE32 BF226 BG359 BH973 BI257 BJ229 BM1 BN673 BO591 BR55 BS1 BT975 BW267 BY375 BZ501 CA1 CD243 CF236 CG242 CH41 CI225 CK682 CL56 CM237 CN86 CO57 CR506 CU53 CV238 CW599 CY357 CZ420 DE49 DJ253 DK45 DM1 DO1 DZ213 EC593 EE372 EG20 ER291 ES34 ET251 FI358 FJ679 FK500 FM691 FO298 FR33 GA241 GB44 GD1 GE995 GF594 GH233 GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GT502 GU1 GW245 GY592 HK852 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IN91 IQ964 IR98 IS354 IT39 JM1 JO962 JP81 KE254 KG996 KH855 KI686 KM269 KN1 KP850 KR82 KW965 KY1 KZ7 LA856 LB961 LC1 LI423 LK94 LR231 LS266 LT370 LU352 LV371 LY218 MA212 MC377 MD373 ME382 MG261 MH692 MK389 ML223 MM95 MN976 MO853 MQ596 MR222 MS1 MT356 MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227 NG234 NI505 NL31 NO47 NP977 NR674 NZ64 OM968 PA507 PE51 PF689 PG675 PH63 PK92 PL48 PM508 PR1 PS970 PT351 PW680 PY595 QA974 RE262 RO40 RS381 RU7 RW250 SA966 SB677 SC248 SD249 SE46 SG65 SI386 SK421 SL232 SM378 SN221 SO252 SR597 SS211 ST239 SV503 SX1 SY963 SZ268 TC1 TD235 TG228 TH66 TJ992 TL670 TM993 TN216 TO676 TR90 TT1 TV688 TW886 TZ255 UA380 UG256 US1 UY598 UZ998 VC1 VE58 VG1 VI1 VN84 VU678 WF681 WS685 XK383 YE967 YT262 ZA27 ZM260 ZW263"
  .split(" ").map((entry) => [entry.slice(0, 2), entry.slice(2)] as const);
// Shown first: where most visitors are. The rest go by name.
const first = ["ES", "MX", "US", "AR", "CO", "PE", "CL", "VE", "EC", "DO"];
// The country a shared code stands for when it is typed rather than picked.
const mainOf: Record<string, string> = { "1": "US", "7": "RU", "39": "IT", "44": "GB", "47": "NO", "61": "AU", "262": "RE", "590": "GP", "599": "CW" };

const plain = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function DialCode({ value, onChange, lang, className }: { value: string; onChange: (code: string) => void; lang: Locale; className: string }) {
  const L = translator(lang);
  const list = useId();
  const [flags, setFlags] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState("");
  const [open, setOpen] = useState(false);
  // What is being typed; null while the field just shows the chosen code.
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  // The drawings are loaded apart, so they do not weigh on the first screen.
  useEffect(() => {
    import("country-flag-icons/string/3x2").then((all) => setFlags({ ...all })).catch(() => {});
  }, []);

  const names = new Intl.DisplayNames([lang], { type: "region" });
  const all = codes.map(([iso, code]) => ({ iso, code, name: names.of(iso) ?? iso }));
  const rank = (iso: string) => (first.includes(iso) ? first.indexOf(iso) : first.length);
  all.sort((a, b) => rank(a.iso) - rank(b.iso) || a.name.localeCompare(b.name, lang));

  const wanted = plain((query ?? "").replace(/^\+/, "").trim());
  const matches = !wanted ? all : /^\d+$/.test(wanted) ? all.filter((c) => c.code.startsWith(wanted)) : all.filter((c) => plain(c.name).includes(wanted));
  const chosen = all.find((c) => c.iso === picked && c.code === value) ?? all.find((c) => c.iso === mainOf[value]) ?? all.find((c) => c.code === value);
  const image = (iso: string) => (flags[iso] ? `data:image/svg+xml,${encodeURIComponent(flags[iso])}` : "");

  const close = () => {
    setOpen(false);
    setQuery(null);
  };
  const pick = (country: { iso: string; code: string }) => {
    setPicked(country.iso);
    onChange(country.code);
    close();
  };
  const show = () => {
    setOpen(true);
    setActive(0);
  };

  useEffect(() => {
    if (open) document.getElementById(`${list}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, list]);

  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
      {chosen && query === null && image(chosen.iso) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image(chosen.iso)} alt={chosen.name} className="pointer-events-none absolute top-1/2 left-3 mt-0.5 h-4 w-6 -translate-y-1/2 rounded-sm" />
      )}
      <input name="country_code" role="combobox" aria-expanded={open} aria-controls={list} aria-autocomplete="list" aria-activedescendant={open && matches[active] ? `${list}-${active}` : undefined}
        aria-label={L("Código de área o país|Area code or country")} autoComplete="tel-country-code" maxLength={30} placeholder={L("País|Country")}
        value={query ?? (value ? `+${value}` : "")}
        className={`${className} ${chosen && query === null ? "pl-11" : ""} pr-8`}
        onClick={show}
        onChange={(e) => {
          const text = e.target.value;
          setQuery(text);
          show();
          // Digits are the code itself; a name only searches, leaving the code as it was.
          if (/^[+\d\s]*$/.test(text)) onChange(text.replace(/\D/g, "").slice(0, 4));
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) return show();
            setActive((i) => Math.max(0, Math.min(matches.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
          } else if (e.key === "Enter" && open) {
            e.preventDefault();
            if (matches[active]) pick(matches[active]);
          } else if (e.key === "Escape") close();
        }} />
      <button type="button" tabIndex={-1} aria-label={L("Ver países|See countries")} className="absolute top-1/2 right-1 mt-0.5 -translate-y-1/2 cursor-pointer px-2 py-1 text-muted"
        onMouseDown={(e) => e.preventDefault()} onClick={() => (open ? close() : show())}>▾</button>
      {open && (
        <ul id={list} role="listbox" className="absolute left-0 z-30 mt-1 max-h-64 w-[min(20rem,80vw)] overflow-auto rounded-xl border border-navy/15 bg-white py-1 text-base shadow-xl">
          {matches.map((c, i) => (
            <li key={c.iso} id={`${list}-${i}`} role="option" aria-selected={i === active} tabIndex={-1}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${i === active ? "bg-brand/10" : ""}`}
              onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(c)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {image(c.iso) ? <img src={image(c.iso)} alt="" className="h-4 w-6 shrink-0 rounded-sm" /> : <span className="h-4 w-6 shrink-0" />}
              <span className="grow">{c.name}</span>
              <span className="text-muted tabular-nums">+{c.code}</span>
            </li>
          ))}
          {matches.length === 0 && <li className="px-3 py-2 text-muted">{L("Sin resultados|No results")}</li>}
        </ul>
      )}
    </div>
  );
}
