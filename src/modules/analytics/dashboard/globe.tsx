"use client";

import { geoContains, geoDistance, geoGraticule10, geoNaturalEarth1, geoOrthographic, geoPath } from "d3-geo";
import { useEffect, useMemo, useRef, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";
import type { Locations, Point } from "../server/geo";
import { CountryMap, loadRegions } from "./country-map";

export type GlobeText = {
  title: string; help: string; countries: string; places: string; visits: string; visitors: string; unknown: string;
  back: string; loading: string; noRegions: string; open: string; globe: string; map: string; spin: string; stop: string; zoomIn: string; zoomOut: string; empty: string; more: string; credit: string;
};

const atlas = world as unknown as Topology<{ countries: GeometryCollection }>;
const shapes = feature(atlas, atlas.objects.countries).features;
const W = 640;
const H = 440;
const button = "cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-1 text-sm hover:border-brand aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white";

export function Globe({ data, t, help }: { data: Locations; t: GlobeText; help: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [rotation, setRotation] = useState<[number, number]>(() => {
    const top = data.places[0];
    return top ? [-top.lon, -Math.max(-35, Math.min(35, top.lat))] : [60, -15];
  });
  const [zoom, setZoom] = useState(1);
  const [spin, setSpin] = useState(true);
  const [hover, setHover] = useState("");
  const [all, setAll] = useState(false);
  const [country, setCountry] = useState("");
  // The camera of a flight on the flat map (the globe turns and zooms instead).
  const [camera, setCamera] = useState({ k: 1, x: W / 2, y: H / 2 });
  const [flying, setFlying] = useState(false);
  const [fade, setFade] = useState(1);
  const [leaving, setLeaving] = useState(false);
  const frame = useRef(0);
  // Keeps the card as tall as before while one view replaces the other, so the page does not jump.
  const stage = useRef<HTMLDivElement>(null);
  const [hold, setHold] = useState(0);
  const keepHeight = () => setHold(stage.current?.offsetHeight ?? 0);
  const before = useRef({ zoom: 1, spin: false });
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const drag = useRef<{ x: number; y: number; start: [number, number] } | null>(null);

  useEffect(() => {
    setReady(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setSpin(false);
  }, []);
  useEffect(() => {
    if (!spin || flat || hover || flying || country) return;
    const timer = setInterval(() => !drag.current && document.visibilityState === "visible" && setRotation(([x, y]) => [x + 0.2, y]), 50);
    return () => clearInterval(timer);
  }, [spin, flat, hover, flying, country]);

  const visited = useMemo(() => {
    const names = new Set(data.countries.map((c) => c.english));
    return new Set(shapes.filter((shape) => names.has(String((shape.properties as { name?: string } | null)?.name)) || data.places.some((p) => geoContains(shape, [p.lon, p.lat]))));
  }, [data.countries, data.places]);

  const projection = flat
    ? geoNaturalEarth1().scale(118 * zoom).translate([W / 2, H / 2]).rotate([0, 0])
    : geoOrthographic().scale(205 * zoom).translate([W / 2, H / 2]).rotate([rotation[0], rotation[1]]).clipAngle(90);
  const draw = geoPath(projection);

  // Places that would overlap on screen share one bubble with the sum.
  const bubbles: { x: number; y: number; visits: number; names: string[]; codes: Set<string>; at: Point }[] = [];
  for (const p of data.places) {
    if (!flat && geoDistance([p.lon, p.lat], [-rotation[0], -rotation[1]]) > Math.PI / 2 - 0.05) continue;
    const xy = projection([p.lon, p.lat]);
    if (!xy) continue;
    const near = bubbles.find((b) => Math.hypot(b.x - xy[0], b.y - xy[1]) < 24);
    if (near) {
      near.visits += p.visits;
      near.names.push(p.label);
      near.codes.add(p.code);
    } else bubbles.push({ x: xy[0], y: xy[1], visits: p.visits, names: [p.label], codes: new Set([p.code]), at: p });
  }
  const most = Math.max(1, ...bubbles.map((b) => b.visits));
  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Runs a camera movement, from 0 to 1, easing in and out. */
  const fly = (step: (eased: number, t: number) => void, done?: () => void, duration = 900) => {
    cancelAnimationFrame(frame.current);
    setFlying(true);
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / duration);
      step(t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, t);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else {
        setFlying(false);
        done?.();
      }
    };
    frame.current = requestAnimationFrame(tick);
  };
  /** Turns the globe (the short way round) and zooms towards a place. */
  const glide = (p: Point, to: number, done?: () => void) => {
    const [x, y] = rotation;
    const from = zoom;
    const dx = ((((-p.lon - x) % 360) + 540) % 360) - 180;
    fly((e) => {
      setRotation([x + dx * e, y + (-p.lat - y) * e]);
      setZoom(from + (to - from) * e);
    }, done);
  };
  const focus = (p: Point) => {
    setSpin(false);
    setFlat(false);
    const to = Math.max(zoom, 1.6);
    if (!still()) return glide(p, to);
    setRotation([-p.lon, -p.lat]);
    setZoom(to);
  };
  const anchor = (code: string) => data.places.find((p) => p.code === code);
  /** The dive into a country: the camera closes in on it until its regions take over. */
  const enter = (code: string) => {
    setHover("");
    const p = anchor(code);
    if (!p || still() || flying) return setCountry(code);
    before.current = { zoom, spin };
    keepHeight();
    // The outlines are fetched during the flight; the map opens when both are ready.
    const outlines = loadRegions(code).catch(() => null);
    const open = () =>
      void outlines.then(() => {
        setCountry(code);
        setFade(1);
        setCamera({ k: 1, x: W / 2, y: H / 2 });
      });
    if (!flat) {
      const [x, y] = rotation;
      const dx = ((((-p.lon - x) % 360) + 540) % 360) - 180;
      return fly((e, t) => {
        setRotation([x + dx * e, y + (-p.lat - y) * e]);
        setZoom(zoom + (7 - zoom) * e);
        setFade(1 - 0.75 * Math.max(0, t - 0.65) / 0.35);
      }, open);
    }
    const xy = projection([p.lon, p.lat]) ?? [W / 2, H / 2];
    fly((e, t) => {
      setCamera({ k: 1 + 5 * e, x: W / 2 + (xy[0] - W / 2) * e, y: H / 2 + (xy[1] - H / 2) * e });
      setFade(1 - 0.75 * Math.max(0, t - 0.65) / 0.35);
    }, open);
  };
  /** The way back: the country shrinks and the camera pulls away from the same spot. */
  const leave = () => {
    const p = anchor(country);
    if (!p || still()) return setCountry("");
    setLeaving(true);
    keepHeight();
    setTimeout(() => {
      setLeaving(false);
      setCountry("");
      // The first frame of the globe must already be where the map left off.
      setFade(0.25);
      const to = Math.min(before.current.zoom, 3);
      if (!flat) {
        setRotation([-p.lon, -p.lat]);
        setZoom(7);
        return fly((e, t) => {
          setZoom(7 + (to - 7) * e);
          setFade(0.25 + 0.75 * Math.min(1, t / 0.35));
        }, () => {
          setSpin(before.current.spin);
          setHold(0);
        });
      }
      const xy = geoNaturalEarth1().scale(118 * zoom).translate([W / 2, H / 2])([p.lon, p.lat]) ?? [W / 2, H / 2];
      setCamera({ k: 6, x: xy[0], y: xy[1] });
      fly((e, t) => {
        setCamera({ k: 6 - 5 * e, x: xy[0] + (W / 2 - xy[0]) * e, y: xy[1] + (H / 2 - xy[1]) * e });
        setFade(0.25 + 0.75 * Math.min(1, t / 0.35));
      }, () => setHold(0));
    }, 350);
  };
  // A bubble of one country opens it; one that mixes countries moves closer until they part.
  const press = (b: (typeof bubbles)[number]) => {
    setHover("");
    if (b.codes.size === 1) return enter(b.at.code);
    // Several countries in one bubble: move closer until they part.
    setSpin(false);
    setFlat(false);
    glide(b.at, Math.min(6, Math.max(zoom, 1.6) * 1.6));
  };
  const opened = data.countries.find((c) => c.code === country);
  const shown = bubbles.find((b) => b.names[0] === hover);
  const top = Math.max(1, data.countries[0]?.visits ?? 1);

  return (
    <section className="relative mt-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
      <h3 className="text-2xl font-bold">{t.title}{help}</h3>
      {data.countries.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}
      <div ref={stage} style={hold ? { minHeight: hold } : undefined}>
      {opened ? (
        <CountryMap code={country} name={opened.label} places={data.places.filter((p) => p.code === country)} t={t} leaving={leaving} onBack={leave} />
      ) : (
      <>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={button} aria-pressed={!flat} onClick={() => setFlat(false)}>🌍 {t.globe}</button>
        <button type="button" className={button} aria-pressed={flat} onClick={() => setFlat(true)}>🗺 {t.map}</button>
        {!flat && <button type="button" className={button} onClick={() => setSpin(!spin)}>{spin ? `⏸ ${t.stop}` : `▶ ${t.spin}`}</button>}
        <button type="button" className={button} aria-label={t.zoomIn} title={t.zoomIn} onClick={() => setZoom((z) => Math.min(6, z * 1.4))}>＋</button>
        <button type="button" className={button} aria-label={t.zoomOut} title={t.zoomOut} onClick={() => setZoom((z) => Math.max(1, z / 1.4))}>－</button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="relative min-w-0">
          {ready && (
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.title} tabIndex={0}
              className={`w-full select-none ${flat ? "" : "cursor-grab touch-none active:cursor-grabbing"}`}
              onPointerDown={(event) => {
                if (flat) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { x: event.clientX, y: event.clientY, start: rotation };
              }}
              onPointerMove={(event) => {
                const from = drag.current;
                if (!from) return;
                const speed = 0.4 / zoom;
                setRotation([from.start[0] + (event.clientX - from.x) * speed, Math.max(-90, Math.min(90, from.start[1] - (event.clientY - from.y) * speed))]);
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={(event) => {
                const step = ({ ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] } as Record<string, [number, number]>)[event.key];
                if (!step || flat) return;
                event.preventDefault();
                setSpin(false);
                setRotation(([x, y]) => [x + step[0], y + step[1]]);
              }}>
              <g opacity={fade} transform={`translate(${W / 2},${H / 2}) scale(${camera.k}) translate(${-camera.x},${-camera.y})`}>
              <path d={draw({ type: "Sphere" }) ?? ""} className="fill-mist stroke-navy/20" />
              <path d={draw(geoGraticule10()) ?? ""} className="fill-none stroke-navy/10" />
              {shapes.map((shape, index) => (
                <path key={index} d={draw(shape) ?? ""} className={visited.has(shape) ? "fill-brand/25 stroke-white" : "fill-navy/15 stroke-white"} />
              ))}
              {bubbles.map((b) => {
                const r = 10 + 14 * Math.sqrt(b.visits / most);
                return (
                  <g key={b.names[0]} transform={`translate(${b.x},${b.y})`} role="button" tabIndex={0} aria-label={`${b.visits} ${t.visits}: ${b.names[0]}. ${t.open}`} className="cursor-pointer"
                    onPointerDown={(event) => event.stopPropagation()} onClick={() => press(b)} onKeyDown={(event) => event.key === "Enter" && press(b)} onPointerEnter={() => setHover(b.names[0])} onPointerLeave={() => setHover("")}>
                    <circle r={r} className="fill-brand stroke-white" strokeWidth={2} />
                    <text textAnchor="middle" dy="0.35em" className="fill-white text-[13px] font-bold">{b.visits}</text>
                  </g>
                );
              })}
              </g>
            </svg>
          )}
          {shown && (
            <div role="status" className="pointer-events-none absolute left-2 top-2 max-w-xs rounded-md bg-navy p-3 text-sm text-white shadow-lg">
              <strong>{shown.visits}</strong> {t.visits}
              {shown.names.slice(0, 6).map((name) => <span key={name} className="block">{name}</span>)}
              {shown.names.length > 6 && <span className="block">+{shown.names.length - 6}</span>}
              <span className="mt-1 block opacity-80">{t.open}</span>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <h4 className="font-bold">{t.countries}</h4>
          <ul className="mt-1 max-h-48 overflow-y-auto text-sm">
            {data.countries.map((c) => (
              <li key={c.label} className="relative flex items-center gap-2 py-1">
                <span className="grow-x absolute inset-y-0 left-0 rounded bg-brand/10" style={{ width: `${(c.visits / top) * 100}%` }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.flag && <img src={c.flag} alt="" width={18} height={12} className="relative" />}
                <button type="button" className="relative grow cursor-pointer text-left hover:underline" title={t.open} onClick={() => enter(c.code ?? "")}>{c.label}</button>
                <span className="relative font-semibold tabular-nums">{c.visits}</span>
                <span className="relative w-20 text-right text-muted tabular-nums">{c.visitors} {t.visitors}</span>
              </li>
            ))}
          </ul>
          <h4 className="mt-3 font-bold">{t.places}</h4>
          <ul className="mt-1 max-h-64 overflow-y-auto text-sm">
            {data.places.slice(0, all ? 300 : 15).map((p) => (
              <li key={p.label}>
                <button type="button" className="flex w-full cursor-pointer items-center gap-2 rounded px-1 py-1 text-left hover:bg-mist" onClick={() => focus(p)}>
                  <span className="grow">{p.label}</span>
                  <span className="font-semibold tabular-nums">{p.visits}</span>
                </button>
              </li>
            ))}
          </ul>
          {!all && data.places.length > 15 && <button type="button" className="mt-1 cursor-pointer text-sm underline" onClick={() => setAll(true)}>{t.more} ({data.places.length - 15})</button>}
        </div>
      </div>
      </>
      )}
      </div>
      <p className="mt-3 text-xs text-muted">
        {data.unknown > 0 && <>{t.unknown}: {data.unknown}. </>}
        {t.credit} <a href="https://db-ip.com" target="_blank" rel="noreferrer" className="underline">IP Geolocation by DB-IP</a>.
      </p>
    </section>
  );
}
