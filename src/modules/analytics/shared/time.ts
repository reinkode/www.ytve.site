// Everything is stored in UTC; days are counted in the time zone of whoever looks at the dashboard.
export const ZONE_COOKIE = "tz";

const DAY = 86_400_000;

/** The zone the browser announced, or UTC when it is missing or unknown. */
export function validZone(zone?: string) {
  try {
    if (zone) return new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone;
  } catch {
    // Not a time zone.
  }
  return "UTC";
}

/** Tells the calendar day (YYYY-MM-DD) an instant falls on in a zone. */
export function dayIn(zone: string) {
  const format = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
  return (instant: string | number) => format.format(new Date(instant));
}

export const shiftDay = (day: string, by: number) => new Date(Date.parse(day) + by * DAY).toISOString().slice(0, 10);
