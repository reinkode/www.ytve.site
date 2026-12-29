# Quiz module

Step-by-step questionnaires that end in a personalised report, published at private addresses
(`/q/<20 random characters>`) and managed under Quizzes in the dashboard.

| Folder | Contents |
| --- | --- |
| `config.ts` | **The only file that knows the website**: brand, booking calendar, link folder |
| `types.tsx` | The kinds of quiz that can be created |
| `youtube-plan/` | YouTube diagnosis: questions, calculations, advice, screens and report |
| `server/` | Quizzes and answers in the database; reading a YouTube channel |
| `api/` | Saving answers and asking for channel figures |
| `dashboard/` | The manager screen |

It uses the database, sign-in, rate limit and confirmation window of `src/modules/analytics`.
Outside this folder it only needs `src/app/[lang]/q/[token]/page.tsx`, `src/app/api/quiz/` and its line in
`src/modules/analytics/sections.ts`.

Environment: `YOUTUBE_API_KEY` (optional, YouTube Data API v3). Without it the report is built from the
answers only. Booking calendar: `contact.booking` in `src/content/site.ts`.
