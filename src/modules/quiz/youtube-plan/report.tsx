"use client";
// The diagnosis shown at the end, built from the answers and the channel's public figures.
import { useEffect, useRef, useState } from "react";
import { bookingUrl, type Locale } from "../config";
import type { Answers } from "../server/store";
import { areaActions, areaNotes } from "./advice";
import { areaScores, channelMetrics, goalPath, overall, rhythm, weakest, type Area, type ChannelData, type Goal, type Metrics } from "./calc";
import { labelOf, translator } from "./content";

type T = (pair: string) => string;
type Grade = "ok" | "warn" | "bad" | "na";
type Row = [name: string, value: string, reference: string, grade: Grade];

const grades: Record<Grade, [string, string]> = {
  ok: ["Bien|Good", "bg-[#006300]/10 text-[#006300]"], warn: ["Mejorable|Needs work", "bg-amber-100 text-amber-800"],
  bad: ["Crítico|Critical", "bg-brand/10 text-brand"], na: ["—|—", "bg-mist text-muted"],
};
const gradeOf = (value: number, ok: number, warn: number): Grade => (value >= ok ? "ok" : value >= warn ? "warn" : "bad");
const scoreGrade = (v: number) => gradeOf(v, 70, 45);
const level = (v: number) => (v < 40 ? "Bajo|Low" : v < 60 ? "Medio|Medium" : v < 80 ? "Bueno|Good" : "Alto|High");
const bar = { ok: "bg-[#006300]", warn: "bg-amber-500", bad: "bg-brand", na: "bg-navy/30" };

const Badge = ({ L, grade, label }: { L: T; grade: Grade; label?: string }) => <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-sm font-semibold ${grades[grade][1]}`}>{L(label ?? grades[grade][0])}</span>;

function Block({ kicker, title, children }: { kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm sm:p-7">
      <p className="text-base font-semibold text-brand">{kicker}</p>
      <h2 className="mb-3 text-3xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

function Table({ L, rows }: { L: T; rows: Row[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[30rem] text-left text-base">
        <tbody>
          {rows.map(([name, value, reference, grade]) => (
            <tr key={name} className="border-t border-navy/10 align-top">
              <td className="py-2 pr-3">{L(name)}</td><td className="pr-3 font-semibold tabular-nums">{value}</td>
              <td className="pr-3 text-sm text-muted">{L(reference)}</td><td className="text-right"><Badge L={L} grade={grade} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Ring({ L, value }: { L: T; value: number }) {
  const length = 2 * Math.PI * 54;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 140 140" className="size-28 shrink-0 -rotate-90" role="img" aria-label={`${L("Puntaje general|Overall score")} ${value}%`}>
        <circle cx="70" cy="70" r="54" fill="none" strokeWidth="12" className="stroke-navy/10" />
        <circle cx="70" cy="70" r="54" fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-brand" strokeDasharray={`${(length * value) / 100} ${length}`} />
      </svg>
      <div>
        <p className="text-5xl font-semibold leading-none">{value}%</p>
        <p className="text-sm text-muted">{L("Puntaje general|Overall score")}</p>
        <Badge L={L} grade={scoreGrade(value)} label={level(value)} />
      </div>
    </div>
  );
}

function Radar({ L, areas }: { L: T; areas: Area[] }) {
  const point = (i: number, k: number) => [210 + Math.sin((2 * Math.PI * i) / areas.length) * 100 * k, 150 - Math.cos((2 * Math.PI * i) / areas.length) * 100 * k];
  const shape = (k: (i: number) => number) => areas.map((_, i) => point(i, k(i)).join(",")).join(" ");
  return (
    <svg viewBox="0 0 420 300" className="mx-auto w-full max-w-md" role="img" aria-label={L("Puntaje por área|Score by area")}>
      {[0.25, 0.5, 0.75, 1].map((k) => <polygon key={k} points={shape(() => k)} fill="none" className="stroke-navy/15" />)}
      <polygon points={shape((i) => areas[i].value / 100)} strokeWidth="2" className="fill-brand/15 stroke-brand" />
      {areas.map((area, i) => {
        const [x, y] = point(i, 1.18);
        return <text key={area.id} x={x} y={y} fontSize="12" className="fill-muted" textAnchor={x < 202 ? "end" : x > 218 ? "start" : "middle"}>{L(area.name).split(" ")[0]}</text>;
      })}
    </svg>
  );
}

/** Upright bars with a label under some of them. */
function Bars({ label, data, height = 150 }: { label: string; data: { value: number; title: string; under?: string; above?: string; tone?: string }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div role="img" aria-label={label} className="flex items-end gap-1" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} title={d.title} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
          {d.above && <span className="text-sm tabular-nums text-muted">{d.above}</span>}
          <div className={`w-full rounded-t-sm ${d.tone ?? "bg-navy/40"}`} style={{ height: `${(d.value / max) * 75}%` }} />
          {d.under && <span className="text-sm text-muted">{d.under}</span>}
        </div>
      ))}
    </div>
  );
}

function ChannelSection({ L, m, fmt, warning }: { L: T; m: Metrics; fmt: (n: number | null, d?: number) => string; warning: string }) {
  const pct = (n: number | null, d = 1) => (n === null ? "–" : `${fmt(n, d)}%`);
  const yes = (b: boolean) => L(b ? "Sí|Yes" : "No|No");
  const chars = L("caracteres|chars");
  const f = m.front, t = m.titles, d = m.descriptions;
  const front: Row[] = [
    ["Descripción del canal|Channel description", `${f.descriptionLength} ${chars}`, "Más de 300, con promesa y enlace|300+, with promise and link", gradeOf(f.descriptionLength, 300, 120)],
    ["Enlace en la descripción|Link in description", yes(f.link), "Debe llevar a tu siguiente paso|Must lead to your next step", f.link ? "ok" : "bad"],
    ["Tráiler para visitantes nuevos|Trailer for new visitors", yes(f.trailer), "Recomendado|Recommended", f.trailer ? "ok" : "warn"],
    ["Banner|Banner", yes(f.banner), "Recomendado|Recommended", f.banner ? "ok" : "warn"],
    ["Palabras clave del canal|Channel keywords", yes(f.keywords), "Con los temas de tu nicho|With your niche topics", f.keywords ? "ok" : "warn"],
    ["Nombre de usuario (@)|Handle (@)", yes(f.handle), "Personalizado|Custom", f.handle ? "ok" : "warn"],
  ];
  const work: Row[] = [
    ["Vídeos publicados en 90 días|Videos in the last 90 days", fmt(m.n90), "≥ 12 (uno por semana)|≥ 12 (one a week)", gradeOf(m.n90, 12, 4)],
    ["Vídeos por semana|Videos per week", fmt(m.perWeek, 1), "≥ 1|≥ 1", gradeOf(m.perWeek, 1, 0.5)],
    ["Días desde tu último vídeo|Days since your last video", fmt(m.sinceLast), "≤ 10|≤ 10", m.sinceLast === null ? "na" : m.sinceLast <= 10 ? "ok" : m.sinceLast <= 30 ? "warn" : "bad"],
    ["Vistas medias (últimos 10)|Average views (last 10)", fmt(m.views), "> 25% de tus suscriptores|> 25% of subscribers", m.reach === null ? "na" : gradeOf(m.reach, 25, 10)],
    ["Vistas medias / suscriptores|Average views / subscribers", pct(m.reach), "> 25% sano · < 10% crítico|> 25% healthy · < 10% critical", m.reach === null ? "na" : gradeOf(m.reach, 25, 10)],
    ["Likes / vistas|Likes / views", pct(m.likes), "3–5% normal|3–5% normal", gradeOf(m.likes, 3, 1.5)],
    ["Comentarios / vistas|Comments / views", pct(m.comments, 2), "> 0,15%|> 0.15%", gradeOf(m.comments, 0.15, 0.05)],
    ["Mejor vídeo vs tu mediana|Best video vs your median", `${fmt(m.outlier, 1)}×`, "Al menos uno ≥ 3×|At least one ≥ 3×", gradeOf(m.outlier, 3, 2)],
    ["Duración media de vídeos largos|Average length of long videos", m.longMinutes === null ? "–" : `${fmt(m.longMinutes, 1)} min`, "8–20 min|8–20 min", m.longMinutes === null ? "na" : m.longMinutes >= 8 && m.longMinutes <= 20 ? "ok" : "warn"],
  ];
  const seo: Row[] = [
    ["Títulos de 40–70 caracteres|Titles of 40–70 characters", pct(t.inRange * 100, 0), "Casi todos|Almost all", gradeOf(t.inRange * 100, 70, 40)],
    ["Largo medio del título|Average title length", `${fmt(t.length)} ${chars}`, "40–70|40–70", t.length >= 40 && t.length <= 70 ? "ok" : "warn"],
    ["Títulos con número|Titles with a number", pct(t.number * 100, 0), "Útil, sin abusar|Useful, not overused", "na"],
    ["Títulos en forma de pregunta o «cómo»|Question or “how to” titles", pct(t.question * 100, 0), "Aprovechan la búsqueda|Use search intent", "na"],
    ["Descripciones con enlace|Descriptions with a link", pct(d.link * 100, 0), "Todas|All of them", gradeOf(d.link * 100, 70, 30)],
    ["Descripciones con llamado a la acción|Descriptions with a call to action", pct(d.action * 100, 0), "Todas|All of them", gradeOf(d.action * 100, 70, 30)],
    ["Descripciones con capítulos|Descriptions with chapters", pct(d.chapters * 100, 0), "En los vídeos largos|On long videos", gradeOf(d.chapters * 100, 60, 20)],
    ["Largo medio de la descripción|Average description length", `${fmt(d.length)} ${chars}`, "> 300|> 300", gradeOf(d.length, 300, 150)],
    ["Etiquetas por vídeo|Tags per video", fmt(d.tags, 1), "≥ 5|≥ 5", gradeOf(d.tags, 5, 1)],
  ];
  const kpis: [string, string][] = [
    [m.subs === null ? L("oculto|hidden") : fmt(m.subs), "suscriptores|subscribers"], [fmt(m.views), "vistas medias (últimos 10)|average views (last 10)"],
    [pct(m.reach, 0), "vistas / suscriptores|views / subscribers"], [fmt(m.n90), "vídeos en 90 días|videos in 90 days"],
  ];
  const recent = m.videos.slice(0, 30).reverse();
  const h3 = "mt-6 mb-2 text-xl font-bold";
  const days = ["L|M", "M|T", "X|W", "J|T", "V|F", "S|S", "D|S"];
  return (
    <Block kicker={L("02 · Tu canal en datos reales|02 · Your channel in real data")} title={m.channel.name}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(([value, name]) => <div key={name} className="rounded-xl bg-mist p-3"><p className="text-2xl font-semibold">{value}</p><p className="text-sm text-muted">{L(name)}</p></div>)}
      </div>
      {recent.length ? (
        <>
          <div className="mt-4">
            <Bars label={L("Vistas por vídeo|Views per video")} data={recent.map((v) => ({ value: v.views, title: `${v.date.slice(0, 10)} · ${v.title}: ${fmt(v.views)}`, tone: v === m.best ? "bg-[#006300]" : v === m.worst ? "bg-brand" : undefined }))} />
          </div>
          <p className="mt-1 text-sm text-muted">{L("Verde: tu mejor vídeo. Rojo: el más flojo. Mediana:|Green: your best video. Red: the weakest. Median:")} {fmt(m.typical)}</p>
        </>
      ) : <p className="mt-3 text-muted">{L("Aún no hay vídeos para graficar.|No videos to chart yet.")}</p>}
      {warning && <p className="mt-3 rounded-xl bg-mist p-3 text-base">{L(warning)}</p>}
      <h3 className={h3}>{L("Portada del canal|Channel front page")}</h3><Table L={L} rows={front} />
      <h3 className={h3}>{L("Constancia y rendimiento|Consistency and performance")}</h3><Table L={L} rows={work} />
      <h3 className={h3}>{L("Títulos y descripciones|Titles and descriptions")}</h3><Table L={L} rows={seo} />
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <h3 className={h3}>{L("Vistas medias por día de publicación|Average views by publishing day")}</h3>
          <Bars label={L("Vistas medias por día de publicación|Average views by publishing day")} data={m.byDay.map((x, i) => ({ value: x.views, title: `${x.count} ${L("vídeos|videos")} · ${fmt(x.views)}`, above: x.count ? fmt(x.views) : undefined, under: L(days[i]) }))} />
        </div>
        <div>
          <h3 className={h3}>{L("Largos frente a cortos|Long vs short")}</h3>
          <dl className="grid gap-2 text-base">
            <div className="flex justify-between gap-3 border-t border-navy/10 pt-2"><dt>{L("Largos (más de 3 min)|Long (over 3 min)")} · {m.nLong}</dt><dd className="font-semibold">{fmt(m.longViews)} {L("vistas|views")}</dd></div>
            <div className="flex justify-between gap-3 border-t border-navy/10 pt-2"><dt>{L("Cortos (hasta 3 min)|Short (up to 3 min)")} · {m.nShort}</dt><dd className="font-semibold">{fmt(m.shortViews)} {L("vistas|views")}</dd></div>
          </dl>
          <p className="mt-2 text-sm text-muted">{L("Sobre tus últimos 30 vídeos.|Across your last 30 videos.")}</p>
        </div>
      </div>
    </Block>
  );
}

function GoalSection({ L, goal, weekly, fmt, unit }: { L: T; goal: Goal; weekly: number; fmt: (n: number | null, d?: number) => string; unit: string }) {
  const title = `${L("Para llegar a|To reach")} ${fmt(goal.target)} ${unit}`;
  if (!goal.views)
    return (
      <Block kicker={L("03 · Tu meta|03 · Your goal")} title={title}>
        <p>{L("Tu meta equivale a|Your goal equals")} <strong>{fmt(goal.monthly)} USD {L("al mes|a month")}</strong>. {L("Para convertirla en llamadas, vistas y vídeos hace falta saber tu precio: lo calculamos contigo en la llamada.|To turn it into calls, views and videos we need your price: we work it out with you on the call.")}</p>
      </Block>
    );
  const rows: [string, number, number][] = [
    ...(goal.unit === "clients"
      ? [["Clientes nuevos al mes|New clients a month", goal.clients, 1], ["Llamadas agendadas al mes|Booked calls a month", goal.calls, 0]] as [string, number, number][]
      : [["Seguidores nuevos al mes|New followers a month", goal.monthly, 1]] as [string, number, number][]),
    ["Vistas necesarias al mes|Views needed a month", goal.views, 0],
  ];
  const needed = goal.views / (weekly * 4.3);
  const times = needed / Math.max(goal.perVideo, 1);
  const posting = `${L("Publicando|Posting")} ${weekly} ${L(weekly > 1 ? "vídeos por semana|videos a week" : "vídeo por semana|video a week")}`;
  return (
    <Block kicker={L("03 · Tu meta|03 · Your goal")} title={title}>
      <p className="text-base text-muted">{L("Tu meta, al revés: lo que cada paso necesita cada mes.|Your goal, backwards: what each step needs every month.")}</p>
      {rows.map(([name, value, decimals]) => (
        <div key={name} className="mt-2 grid grid-cols-[1fr_5rem] items-center gap-x-3 text-base sm:grid-cols-[14rem_1fr_6rem]">
          <span>{L(name)}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-mist max-sm:hidden"><span className="block h-full bg-brand" style={{ width: `${Math.max(2, Math.min(100, (value / goal.views) * 100))}%` }} /></span>
          <strong className="text-right tabular-nums">{fmt(value, decimals)}</strong>
        </div>
      ))}
      <p className="mt-4 rounded-xl bg-mist p-3 text-base">
        {times <= 1
          ? `${posting} ${L("y con tus vistas actuales ya alcanzas esa cifra. Lo que cuenta es no parar.|with your current views you already reach that number. What matters is not stopping.")}`
          : `${posting}, ${L("cada vídeo necesitaría unas|each video would need about")} ${fmt(needed)} ${L("vistas. Hoy tienes|views. Today you have")} ${fmt(goal.perVideo)}: ${L("hay que multiplicarlas por|they need to grow by")} ${fmt(times, 1)}. ${L("Ese es el trabajo que hacemos en la llamada.|That is the work we do on the call.")}`}
        {!goal.fromData && ` ${L("Sin datos de tu canal usamos 300 vistas por vídeo como punto de partida.|Without channel data we start from 300 views per video.")}`}
      </p>
      <p className="mt-3 text-sm text-muted">{L("Supuestos de trabajo: cierras el 20% de las llamadas, una llamada por cada 2.000 vistas y un suscriptor nuevo por cada 100 vistas. Son estimaciones, no garantías.|Working assumptions: you close 20% of calls, one call per 2,000 views and one new subscriber per 100 views. They are estimates, not guarantees.")}</p>
    </Block>
  );
}

function Booking({ L, lang, answers, brake }: { L: T; lang: Locale; answers: Answers; brake: string }) {
  const steps = [
    `${L("Repasamos juntos tu diagnóstico y confirmamos que|We go through your diagnosis together and confirm that")} “${brake}” ${L("es lo primero.|comes first.")}`,
    L("Elegimos el vídeo que publicarías primero y cómo lleva a una conversación contigo.|We choose the video you would publish first and how it leads to a conversation with you."),
    L("Te decimos si tiene sentido trabajar juntos y cómo sería, sin compromiso.|We tell you whether it makes sense to work together and what that looks like, no commitment."),
  ];
  // Cal.com can be shown inside the page; any other calendar opens in its own tab.
  const embed = bookingUrl.startsWith("https://cal.com/")
    ? `${bookingUrl}?${new URLSearchParams({ embed: "true", name: answers.name ?? "", email: answers.email ?? "" })}`
    : "";
  return (
    <section id="call" className="mt-5 rounded-2xl border-2 border-brand bg-white p-5 shadow-sm sm:p-7">
      <p className="text-base font-semibold text-brand">{L("06 · Tu siguiente paso|06 · Your next step")}</p>
      <h2 className="text-3xl font-extrabold">{answers.name}, {L("agenda tu llamada y lo ponemos en marcha|book your call and let’s get started")}</h2>
      <p className="mt-2 text-base text-muted">{L("El diagnóstico te dice qué falla. En la llamada decidimos qué hacer primero, contigo.|The diagnosis tells you what is wrong. On the call we decide what to do first, with you.")}</p>
      <ol className="mt-3 grid list-decimal gap-2 pl-5 text-base">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      {embed && <iframe src={embed} title={L("Calendario|Calendar")} className="mt-5 h-[38rem] w-full rounded-xl border border-navy/10" />}
      <a className="btn btn-brand mt-5" href={bookingUrl || `/${lang}/#contact`} target="_blank" rel="noopener noreferrer">{L("Agendar mi llamada|Book my call")}</a>
    </section>
  );
}

export function Report({ lang, answers, data }: { lang: Locale; answers: Answers; data: ChannelData | null }) {
  const L = translator(lang);
  const fmt = (n: number | null, d = 0) => (n === null || Number.isNaN(n) ? "–" : n.toLocaleString(lang === "en" ? "en-US" : "es-ES", { maximumFractionDigits: d }));
  const m = channelMetrics(data);
  const areas = areaScores(answers, m);
  const score = overall(areas);
  const order = weakest(areas);
  const brake = order[0];
  const goal = goalPath(answers, m);
  const weekly = rhythm(goal, m);
  const unit = !goal ? "" : L(goal.unit === "revenue" ? "USD de facturación|USD in revenue" : goal.unit === "followers" ? "seguidores|followers" : "clientes|clients");
  const goalText = goal ? `${fmt(goal.target)} ${unit}` : "";
  const warning = !data || data.state === "ok" ? "" : data.state === "not_found"
    ? "No encontramos ese canal. Revisa el enlace; mientras tanto usamos tus respuestas.|We could not find that channel. Check the link; meanwhile we use your answers."
    : "No pudimos leer tu canal ahora mismo. Usamos tus respuestas.|We could not read your channel right now. We use your answers.";
  const niche = answers.niche === "other" ? answers.niche_other : labelOf("niche", answers.niche ?? "", lang);
  const first = order.slice(0, 3).flatMap((a, i) => (i === 0 ? areaActions[a.id] : [areaActions[a.id][0]])).slice(0, 4);
  const phases: [string, string, string[]][] = [
    ["Semanas 1–4|Weeks 1–4", "Base|Foundations", first.map(L)],
    ["Semanas 5–8|Weeks 5–8", "Producir|Produce", [
      `${L("Publica|Publish")} ${weekly} ${L(weekly > 1 ? "vídeos por semana, siempre desde tu lista de temas.|videos a week, always from your topic list." : "vídeo por semana, siempre desde tu lista de temas.|video a week, always from your topic list.")}`,
      L("Cierra cada vídeo con una invitación a agendar una llamada contigo.|End every video with an invitation to book a call with you."),
      m?.best ? `${L("Copia la estructura de tu mejor vídeo:|Copy the structure of your best video:")} «${m.best.title}».` : L("Graba primero el vídeo que responde la pregunta que más te hacen tus clientes.|First record the video that answers the question your clients ask most."),
    ]],
    ["Semanas 9–12|Weeks 9–12", "Convertir|Convert", [
      L("Repite el formato de tus 2 vídeos con más vistas.|Repeat the format of your 2 best videos."),
      L("Cada semana revisa en YouTube Studio el CTR y la retención de lo último que publicaste.|Every week check CTR and retention in YouTube Studio for your latest video."),
      goal ? `${L("En la semana 12, mide cuánto te acercaste a tu meta:|In week 12, measure how close you got to your goal:")} ${goalText}.` : L("En la semana 12, mide cuántas llamadas llegaron desde YouTube.|In week 12, measure how many calls came from YouTube."),
    ]],
  ];
  const hidden: Row[] = ["CTR de miniaturas e impresiones|Thumbnail CTR and impressions", "Retención y tiempo de visualización|Retention and watch time", "De dónde llegan tus vistas (búsqueda, sugeridos, externos)|Where your views come from (search, suggested, external)", "Quién te ve: edad, país y suscriptores frente a no suscriptores|Who watches: age, country, subscribers vs non-subscribers"]
    .map((name) => [name, "–", "Solo lo ve el dueño del canal|Only the channel owner sees it", "na"]);

  // The floating button gives way once the booking section is on screen.
  const [atCall, setAtCall] = useState(false);
  const call = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setAtCall(entry.isIntersecting));
    if (call.current) watcher.observe(call.current);
    return () => watcher.disconnect();
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-24 pt-8">
      <p className="text-base font-semibold text-brand">{L("Tu diagnóstico de YouTube|Your YouTube diagnosis")} · {answers.name}</p>
      <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">
        {goal && <>{L("Tu meta|Your goal")}: <span className="text-brand">{goalText}</span>. </>}
        {L("Lo único que te frena|The one thing in the way")}: <span className="text-brand">{L(brake.short)}.</span>
      </h1>
      <div className="mt-5 flex flex-wrap items-center gap-6">
        <Ring L={L} value={score} />
        <div>
          <p className="mb-3 flex flex-wrap gap-2 text-sm">{[niche, m && m.subs !== null ? `${fmt(m.subs)} ${L("suscriptores|subscribers")}` : "", m ? `${fmt(m.total)} ${L("vídeos|videos")}` : L("Sin canal todavía|No channel yet")].filter(Boolean).map((tag) => <span key={tag} className="rounded-full border border-navy/15 bg-white px-3 py-1">{tag}</span>)}</p>
          <a className="btn btn-brand" href="#call">{L("Agendar mi llamada|Book my call")}</a>
          <p className="mt-2 text-sm text-muted">{L("Gratis. Elige el día y la hora que mejor te venga.|Free. Pick the day and time that suit you.")}</p>
        </div>
      </div>
      {answers.brake && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-navy/10 bg-white p-4"><p className="text-sm text-muted">{L("Tú dijiste que lo que más te frena es|You said what holds you back most is")}</p><p className="font-semibold">{labelOf("brake", answers.brake, lang)}</p></div>
          <div className="rounded-xl border-2 border-brand bg-white p-4"><p className="text-sm text-muted">{L("Lo que dicen tus datos|What your data says")}</p><p className="font-semibold">{L(brake.name)} ({brake.value}/100)</p></div>
        </div>
      )}

      <Block kicker={L("01 · Dónde estás|01 · Where you are")} title={L("Tu puntaje por área|Your score by area")}>
        <Radar L={L} areas={areas} />
        <p className="text-base text-muted">{L("Cada área va de 0 a 100. Arregla primero la más baja: es la que más frena todo lo demás.|Each area goes from 0 to 100. Fix the lowest first: it holds back everything else.")}</p>
        <div className="mt-4 grid gap-3">
          {areas.map((a) => {
            const grade = scoreGrade(a.value);
            return (
              <div key={a.id} className={`rounded-xl border p-4 ${a.id === brake.id ? "border-brand bg-brand/5" : "border-navy/10"}`}>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <strong>{L(a.name)}</strong>
                  {a.id === brake.id && <span className="rounded-full bg-brand px-2 text-sm font-bold text-white">{L("Aquí|Here")}</span>}
                  <span className="mr-auto text-sm text-muted">{L(a.fromData ? "con datos de tu canal|from your channel data" : "según tus respuestas|from your answers")}</span>
                  <strong>{a.value}%</strong><Badge L={L} grade={grade} />
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-mist"><div className={`h-full ${bar[grade]}`} style={{ width: `${a.value}%` }} /></div>
                <p className="mt-2 text-base text-muted">{L(areaNotes[a.id][grade === "ok" ? 1 : 0])}</p>
              </div>
            );
          })}
        </div>
      </Block>

      {m ? <ChannelSection L={L} m={m} fmt={fmt} warning={warning} /> : (
        <Block kicker={L("02 · Tu punto de partida|02 · Your starting point")} title={L(answers.youtube ? "Este informe usa tus respuestas|This report uses your answers" : "Empiezas de cero, y eso tiene ventaja|You start from zero, and that is an advantage")}>
          <p>{L(answers.youtube ? "El diagnóstico se apoya en tus respuestas.|The diagnosis rests on your answers." : "Todavía no hay canal que leer, así que el diagnóstico se apoya en tus respuestas. Lo primero será elegir el tema, el formato y el primer vídeo con criterio, antes de grabar nada.|There is no channel to read yet, so the diagnosis rests on your answers. First we pick the topic, the format and the first video with care, before recording anything.")}</p>
          {warning && <p className="mt-3 rounded-xl bg-mist p-3 text-base">{L(warning)}</p>}
        </Block>
      )}

      {goal && <GoalSection L={L} goal={goal} weekly={weekly} fmt={fmt} unit={unit} />}

      <Block kicker={L("04 · Plan de 90 días|04 · 90-day plan")} title={L("Qué hacer, en este orden|What to do, in this order")}>
        <div className="grid gap-3 md:grid-cols-3">
          {phases.map(([weeks, name, items]) => (
            <div key={weeks} className="rounded-xl bg-mist p-4">
              <p className="text-sm font-semibold text-brand">{L(weeks)}</p>
              <h3 className="text-2xl font-bold">{L(name)}</h3>
              <ul className="mt-2 grid list-disc gap-2 pl-4 text-base">{items.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          ))}
        </div>
      </Block>

      <Block kicker={L("05 · Lo que no se ve desde fuera|05 · What cannot be seen from outside")} title={L("Se revisa en la llamada|We review it on the call")}>
        <p className="mb-2 text-base text-muted">{L("YouTube solo muestra estos datos al dueño del canal. Si los traes a la llamada, el diagnóstico se vuelve mucho más preciso.|YouTube only shows these to the channel owner. Bring them to the call and the diagnosis becomes far more precise.")}</p>
        <Table L={L} rows={hidden} />
      </Block>

      <div ref={call}><Booking L={L} lang={lang} answers={answers} brake={L(brake.short)} /></div>
      <p className="mt-5 text-center text-sm text-muted">{L("Las cifras salen de lo que respondiste y de los datos públicos de tu canal. Son estimaciones, no garantías.|Figures come from your answers and your channel’s public data. They are estimates, not guarantees.")}</p>
      {!atCall && <a className="btn btn-brand fixed bottom-4 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap shadow-lg" href="#call">{L("Agendar mi llamada|Book my call")}</a>}
    </main>
  );
}
