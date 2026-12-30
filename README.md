# www.ytve.site

Website for YouTube con VE, in English and Spanish. Next.js 16, TypeScript and Tailwind CSS 4, in server mode.

## Run it locally
On Windows, double-click `start.bat`. Or from a terminal:
```bash
pnpm install
pnpm dev         # http://localhost:3000
```

## Change content
- Contact details, links and video IDs: `src/content/site.ts`.
- Texts: `src/content/en.ts` (English) and `src/content/es.ts` (Spanish). Keep both in step.
- Videos do not update by themselves: add the new ID and its title in both languages, then rebuild.

## Languages
Pages live under `/en/` and `/es/`. `src/proxy.ts` sends other URLs to the language the visitor picked,
otherwise the browser language, otherwise English.

## Brevo (contact form and CRM)
The form in the services section saves each lead to a Brevo list, with the message as a CRM note.
It only appears when these variables exist at build time (see `.env.example`):

- `BREVO_API_KEY`: API key from Brevo. Server only, never commit it.
- `HOSTINGER_API_TOKEN` (optional): lets the dashboard add an external domain to this website at Hostinger. It gives broad access to the hosting account: server only, never commit it.
- `BREVO_LIST_ID`: numeric ID of the contact list.

Set them in Hostinger (Node.js app, environment variables) and redeploy.

## Dashboard and short links
`/dashboard` shows visitor statistics and manages short links. All of it lives in `src/modules/analytics/` (see its README).
Statistics are first-party and cookieless. It needs these variables:

- `DATABASE_URL`: MySQL connection string (created by Hostinger). Tables are created automatically.
- `DASHBOARD_PASSWORD`: 12 characters or more.

Local test without MySQL: set `SQLITE_PATH=local.db` and `DASHBOARD_PASSWORD`.

## Publish to Hostinger
It runs as a Node.js app connected to GitHub: every `git push` to `master` is built there.

- Framework: Next.js · Package manager: pnpm · Command: `pnpm run build` · Output folder: `.next`
- The build uses Webpack (`--webpack`): Turbopack fails on Hostinger because its local connections are blocked.
- Do not add `output` to `next.config.mjs`: Hostinger replaces it.

Note: the DNS of `ytve.site` (without www) still redirects to api.ytve.site (Trial Reels). To fix it,
change only the record of the root domain and leave the `api` subdomain alone.
