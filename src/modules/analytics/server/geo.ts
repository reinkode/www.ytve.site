// Server-only: approximate country and city of an address, looked up in a local database
// (IP Geolocation by DB-IP, https://db-ip.com, CC BY 4.0). Nothing is sent anywhere.
import path from "node:path";
import * as flags from "country-flag-icons/string/3x2";
import { open } from "maxmind";

const DIR = path.join(process.cwd(), "node_modules", "@ip-location-db", "dbip-city-mmdb");
type Found = { country_code?: string; state1?: string; city?: string; latitude?: number; longitude?: number };
const load = (file: string) => open(path.join(DIR, file));
const readers = new Map<string, ReturnType<typeof load>>();

/** IPv4 and IPv6 are separate files; each is read only when an address of its kind shows up. */
async function reader(file: string) {
  if (!readers.has(file)) readers.set(file, load(file));
  try {
    return await readers.get(file);
  } catch (error) {
    readers.delete(file);
    console.error("Location database error:", error instanceof Error ? error.message : error);
  }
}

export type Place = { code: string; country: string; flag: string; region: string; city: string; lat: number; lon: number };
const nowhere: Place = { code: "", country: "", flag: "", region: "", city: "", lat: NaN, lon: NaN };

/** Looks up every address at once and returns a function to read the results. */
export async function placeLookup(locale: string, ips: string[]) {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const places = new Map<string, Place>();
  for (const raw of new Set(ips)) {
    const ip = raw.replace(/^::ffff:/i, "");
    if (!ip || ip === "unknown") continue;
    const db = await reader(ip.includes(":") ? "dbip-city-ipv6.mmdb" : "dbip-city-ipv4.mmdb");
    try {
      const found = db?.get(ip) as Found | null | undefined;
      const code = found?.country_code;
      if (!found || !code) continue;
      const svg = (flags as Record<string, string>)[code];
      places.set(raw, {
        code, country: names.of(code) ?? code, flag: svg ? `data:image/svg+xml,${encodeURIComponent(svg)}` : "",
        region: found.state1 ?? "", city: found.city ?? "", lat: found.latitude ?? NaN, lon: found.longitude ?? NaN,
      });
    } catch {
      // Not a valid address.
    }
  }
  return (ip: string) => places.get(ip) ?? nowhere;
}

export type Spot = { label: string; code?: string; english?: string; flag: string; visits: number; visitors: number };
export type Point = Spot & { lat: number; lon: number; code: string; city: string };

/** Visits grouped by country and by place, for the lists and the globe. Each hit is [address, visitor]. */
export async function locate(locale: string, hits: [string, string][]) {
  const place = await placeLookup(locale, hits.map(([ip]) => ip));
  const english = new Intl.DisplayNames(["en"], { type: "region" });
  const countries = new Map<string, Spot & { seen: Set<string> }>();
  const points = new Map<string, Point & { seen: Set<string> }>();
  let unknown = 0;
  for (const [ip, visitor] of hits) {
    const p = place(ip);
    if (!p.country) {
      unknown++;
      continue;
    }
    const country = countries.get(p.country) ?? { label: p.country, code: p.code, english: english.of(p.code), flag: p.flag, visits: 0, visitors: 0, seen: new Set<string>() };
    countries.set(p.country, country);
    const label = [...new Set([p.city, p.region, p.country].filter(Boolean))].join(", ");
    const point = points.get(label) ?? { label, code: p.code, city: p.city, flag: p.flag, lat: p.lat, lon: p.lon, visits: 0, visitors: 0, seen: new Set<string>() };
    points.set(label, point);
    for (const item of [country, point]) {
      item.visits++;
      item.seen.add(visitor);
    }
  }
  const sorted = <T extends Spot & { seen: Set<string> }>(map: Map<string, T>) =>
    [...map.values()].map(({ seen, ...rest }) => ({ ...rest, visitors: seen.size })).sort((a, b) => b.visits - a.visits);
  return {
    countries: sorted(countries) as Spot[],
    places: (sorted(points) as Point[]).slice(0, 300),
    unknown,
  };
}

export type Locations = Awaited<ReturnType<typeof locate>>;
