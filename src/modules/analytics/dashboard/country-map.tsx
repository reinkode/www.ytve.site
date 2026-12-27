"use client";

import { geoCentroid, geoContains, geoDistance, geoMercator, geoPath } from "d3-geo";
import type { Feature, Geometry } from "geojson";
import { useEffect, useMemo, useRef, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { Point } from "../server/geo";
import type { GlobeText } from "./globe";

type Region = Feature<Geometry, { n?: string }>;
const W = 640;
const H = 440;
// Outlines already fetched, so a map can be drawn on its very first frame.
const fetched = new Map<string, Region[]>();

export async function loadRegions(code: string) {
  const known = fetched.get(code);
  if (known) return known;
  const response = await fetch(`/analytics-regions/${code}.json`);
  if (!response.ok) throw new Error("no regions");
  const topology = (await response.json()) as Topology<{ regions: GeometryCollection<{ n?: string }> }>;
  const regions = feature(topology, topology.objects.regions).features as Region[];
  fetched.set(code, regions);
  return regions;
}

const button = "cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-1 text-sm hover:border-brand";

/** Regions of one country with the visits of each. The outlines are served by the website itself. */
export function CountryMap({ code, name, places, t, leaving, onBack }: { code: string; name: string; places: Point[]; t: GlobeText; leaving: boolean; onBack: () => void }) {
  const [regions, setRegions] = useState<Region[] | null>(() => fetched.get(code) ?? null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const [hover, setHover] = useState(-1);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let current = true;
    setRegions(fetched.get(code) ?? null);
    setFailed(false);
    setView({ zoom: 1, x: 0, y: 0 });
    loadRegions(code)
      .then((found) => current && setRegions(found))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [code]);

  // Each place belongs to the region that contains it; coastal ones fall back to the nearest.
  const counted = useMemo(() => {
    const totals = (regions ?? []).map((region) => ({ region, center: geoCentroid(region), visits: 0, cities: [] as Point[] }));
    for (const place of places) {
      const at: [number, number] = [place.lon, place.lat];
      let found = totals.find((r) => geoContains(r.region, at));
      found ??= totals.reduce<(typeof totals)[number] | undefined>((best, r) => (!best || geoDistance(r.center, at) < geoDistance(best.center, at) ? r : best), undefined);
      if (found) {
        found.visits += place.visits;
        found.cities.push(place);
      }
    }
    return totals;
  }, [regions, places]);

  // Frame the mainland (around the median region) plus any region with visits, so that far-off
  // territories do not shrink the map.
  const draw = useMemo(() => {
    if (!counted.length) return null;
    const median = (values: number[]) => [...values].sort((x, y) => x - y)[Math.floor(values.length / 2)];
    const middle: [number, number] = [median(counted.map((r) => r.center[0])), median(counted.map((r) => r.center[1]))];
    const near = counted.filter((r) => r.visits || geoDistance(r.center, middle) < 0.6).map((r) => r.region);
    const projection = geoMercator().rotate([-middle[0], 0]).fitExtent([[12, 12], [W - 12, H - 12]], { type: "FeatureCollection", features: near });
    return geoPath(projection);
  }, [counted]);

  const most = Math.max(1, ...counted.map((r) => r.visits));
  const listed = counted.filter((r) => r.visits).sort((a, b) => b.visits - a.visits);
  const zoom = (factor: number) => setView((v) => {
    const next = Math.max(1, Math.min(12, v.zoom * factor));
    return next === 1 ? { zoom: 1, x: 0, y: 0 } : { zoom: next, x: (v.x * next) / v.zoom, y: (v.y * next) / v.zoom };
  });

  return (
    <div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={button} onClick={onBack}>← {t.back}</button>
        <button type="button" className={button} aria-label={t.zoomIn} title={t.zoomIn} onClick={() => zoom(1.6)}>＋</button>
        <button type="button" className={button} aria-label={t.zoomOut} title={t.zoomOut} onClick={() => zoom(1 / 1.6)}>－</button>
        <h4 className="text-xl font-bold">{name}</h4>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="relative min-w-0">
          {failed && <p className="text-muted">{t.noRegions}</p>}
          {!failed && !draw && <p className="text-muted">{t.loading}</p>}
          {draw && (
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={name} className={`${leaving ? "map-out" : "map-in"} w-full cursor-grab touch-none select-none overflow-hidden rounded-xl bg-mist active:cursor-grabbing`}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { x: event.clientX, y: event.clientY };
              }}
              onPointerMove={(event) => {
                const from = drag.current;
                if (!from) return;
                const scale = W / event.currentTarget.getBoundingClientRect().width;
                const dx = (event.clientX - from.x) * scale;
                const dy = (event.clientY - from.y) * scale;
                drag.current = { x: event.clientX, y: event.clientY };
                setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}>
              <g transform={`translate(${W / 2 + view.x},${H / 2 + view.y}) scale(${view.zoom}) translate(${-W / 2},${-H / 2})`}>
                {counted.map((r, index) => (
                  <path key={index} d={draw(r.region) ?? ""} vectorEffect="non-scaling-stroke" onPointerEnter={() => setHover(index)} onPointerLeave={() => setHover(-1)}
                    className={r.visits ? "fill-brand stroke-white" : "fill-navy/15 stroke-white hover:fill-navy/25"}
                    fillOpacity={r.visits ? 0.3 + 0.6 * (r.visits / most) : undefined} />
                ))}
                {counted.map((r, index) => {
                  if (!r.visits) return null;
                  const [x, y] = draw.centroid(r.region);
                  return (
                    <g key={index} transform={`translate(${x},${y}) scale(${1 / view.zoom})`} className="pointer-events-none">
                      <circle r={12 + String(r.visits).length * 2} className="fill-navy stroke-white" strokeWidth={2} />
                      <text textAnchor="middle" dy="0.35em" className="fill-white text-[13px] font-bold">{r.visits}</text>
                    </g>
                  );
                })}
              </g>
            </svg>
          )}
          {counted[hover] && (
            <p role="status" className="pointer-events-none absolute left-2 top-2 rounded-md bg-navy px-3 py-2 text-sm text-white shadow-lg">
              {counted[hover].region.properties.n}: <strong>{counted[hover].visits}</strong> {t.visits}
            </p>
          )}
        </div>
        <ul className="min-w-0 max-h-[28rem] overflow-y-auto text-sm">
          {listed.map((r, index) => (
            <li key={index} className="border-b border-navy/10 py-2">
              <p className="flex gap-2 font-semibold"><span className="grow">{r.region.properties.n}</span><span className="tabular-nums">{r.visits}</span></p>
              {r.cities.map((city) => (
                <p key={city.label} className="flex gap-2 pl-3 text-muted"><span className="grow">{city.city || city.label}</span><span className="tabular-nums">{city.visits}</span></p>
              ))}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
