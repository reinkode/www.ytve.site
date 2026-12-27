/** Small in-memory limiter: true once `key` has been used more than `max` times within `windowMs`. */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string) => {
    const now = Date.now();
    if (hits.size > 5000) hits.clear();
    const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
    recent.push(now);
    hits.set(key, recent);
    return recent.length > max;
  };
}

export const clientIp = (headers: Headers) => headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
