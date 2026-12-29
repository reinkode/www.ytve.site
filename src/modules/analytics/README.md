# Analytics module

Private dashboard, visit statistics and short links for a Next.js website, with no cookies for visitors
and no outside analytics service.

## What is here

| Folder | Contents |
| --- | --- |
| `config.ts` | **The only file that knows the website.** Edit it first. |
| `dashboard/` | The `/dashboard` screens, their texts (English and Spanish) and styles |
| `server/` | Database, sign-in, recording, reports, short links, robot log, country lookup |
| `shared/` | Code used by both the redirect and the form preview |
| `api/` | The handlers for visit tracking and the live view |
| `client/` | `Tracker`, which reports page views from the public pages |

## Install in another website

Needs Next.js 16 (App Router), React 19 and Tailwind CSS 4, running as a Node.js server.

1. Copy this folder to `src/modules/analytics/`, and `public/analytics-regions/` (region outlines for
   the country maps, Natural Earth, public domain) to the same place in the other site.
2. Install the packages:
   `pnpm add mysql2 qrcode maxmind country-flag-icons @ip-location-db/dbip-city-mmdb d3-geo topojson-client world-atlas`
   and `pnpm add -D @types/qrcode @types/d3-geo @types/topojson-client @types/topojson-specification`.
   In `next.config.mjs` add the database to `outputFileTracingIncludes` for `/dashboard`. It is
   DB-IP's free city database (CC BY 4.0): keep the credit shown under the globe.
3. Edit `config.ts`: address of the site, languages, names a short link must not take and the
   hosting's own requests. It expects an i18n file exporting `isLocale`, `localeCookie`,
   `matchLocale` and `Locale` (`"en" | "es"`).
Access: the owner signs in with `DASHBOARD_PASSWORD` and can create users under Settings, each in one
   of three groups (`shared/roles.ts`): admins, full access and readers.
   Administrators can also create workspaces, each with its own members, short links and assigned pages
   (`server/context.ts` decides what each person sees).

4. Add these files, which only give the module its addresses:

   ```ts
   // src/app/dashboard/page.tsx
   export const dynamic = "force-dynamic";
   export { default } from "@/modules/analytics/dashboard/page";

   // src/app/dashboard/live/route.ts
   export const dynamic = "force-dynamic";
   export { GET } from "@/modules/analytics/api/live";

   // src/app/dashboard/session/route.ts  (and dashboard/check/route.ts with api/check, the same way)
   export const dynamic = "force-dynamic";
   export { GET } from "@/modules/analytics/api/session";

   // src/app/api/track/route.ts
   export { POST } from "@/modules/analytics/api/track";
   ```

5. Add `src/app/dashboard/layout.tsx` with the site's fonts, its global CSS,
   `dashboard/dashboard.css` and `getLocale` from `dashboard/locale`.
6. In the Tailwind theme define the colours `brand`, `brand-dark`, `navy`, `mist` and `muted`, the
   `font-display` family and the classes `btn` and `btn-brand`.
7. Put `<Tracker />` from `client/Tracker` in the public layout.
8. In the proxy (middleware) call `shortlinkRedirect(request, event, slug)` from `server/redirect`
   for one-segment addresses, and `recordRobot` from `server/robots` for the pages robots visit.
   Exclude `/dashboard` and `/api` from the matcher.
9. Set the environment variables `DATABASE_URL` (MySQL; tables are created on first use) and
   `DASHBOARD_PASSWORD` (12 characters or more). For local tests, `SQLITE_PATH` replaces MySQL.
10. Say in the privacy page what is stored: page, referrer, address parameters, device, browser,
    language, IP address and its country and city.

Conversions on other websites (`shared/conversion.ts`): add `src/app/api/conversion/route.ts` (`GET, POST` from
`api/conversion`) and `src/app/api/conversion/script/route.ts` (`GET` from `api/conversion-script`).

A form that should count as a conversion calls `recordEvent(headers, "lead", …)` from
`server/analytics` after saving.

## Added domains

Other domains pointed at the website can serve the short links (Dashboard → Domains, general view; each domain has its steps and a connection check). On them
a short name redirects and is counted, with the domain kept on the click; anything else goes to the same address on
the website's own domain. A link may prefer a domain, which is the one shown and copied.
