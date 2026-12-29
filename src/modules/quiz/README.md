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

With `BREVO_API_KEY` and `BREVO_LIST_ID` each answer also goes to Brevo: a contact with `QUIZ_*` attributes (origin, type and name of the quiz among them)
(created when missing) and a CRM note with all the answers.

Environment: `YOUTUBE_API_KEY` (optional, YouTube Data API v3). Without it the report is built from the
answers only. Booking calendar: `contact.booking` in `src/content/site.ts`.

The quiz ends on the call to book (`youtube-plan/booking.tsx`); the full report (`report.tsx`) is kept, unused.

Short links whose destination is a quiz follow it: paused and resumed with it, and on deletion either sent to
another page (by default `/q/unavailable/`) or deleted with their statistics.

New quizzes start paused. The dashboard previews any quiz at `/dashboard/quiz/<token>/` without saving answers.
