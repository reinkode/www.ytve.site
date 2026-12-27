// Normalises the addresses and query parameters we keep in the statistics.
import { isLocale } from "@/i18n/config";

export type Params = Record<string, string>;

/** "/es/prueba/" and "/prueba" are the same address; the language is stored apart. */
export function normalizePath(value: string) {
  const parts = value.split(/[?#]/)[0].toLowerCase().split("/").filter(Boolean);
  if (isLocale(parts[0])) parts.shift();
  return `/${parts.join("/")}`.slice(0, 200);
}

const SECRET = /pass|token|secret|key|auth|session|mail|phone/i;

/** Every query parameter, with anything that looks personal or secret hidden. */
export function parseParams(search: string): Params {
  const params: Params = {};
  for (const [rawKey, rawValue] of [...new URLSearchParams(search)].slice(0, 20)) {
    const key = rawKey.trim().toLowerCase().slice(0, 40);
    const value = rawValue.trim().slice(0, 100);
    if (!/^[\w.-]+$/.test(key) || !value) continue;
    params[key] = SECRET.test(key) || value.includes("@") ? "(hidden)" : value;
    if (JSON.stringify(params).length > 2000) {
      delete params[key];
      break;
    }
  }
  return params;
}

/** Requests made by the hosting itself (LiteSpeed page optimiser, Hostinger network) are not visitors. */
export const isHostingRobot = (ip: string, params: Params) =>
  "lscwp_ctrl" in params || ip.toLowerCase().startsWith("2a02:4780:") || ip === "217.65.157.110";
