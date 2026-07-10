# Webly Sentinal

The detection layer of Webly's SEO product. Point it at a domain → get a Soro-style
competitive **teardown report**: brand summary, competitor map, keyword gaps, content
ideas with estimated traffic, quick wins, and an opportunity score. The report doubles
as the sales artifact sent to prospects.

Read-only by design — article generation/publishing is **Warden**, a separate build.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- cheerio (server-side HTML parsing)
- Anthropic API via raw `fetch` (model constant lives in `lib/anthropic.ts`)

## Run

```sh
cp .env.example .env.local   # add your ANTHROPIC_API_KEY (needed from Phase 2)
npm install
npm run dev
# open http://localhost:3000
```

## Build status

- [x] **Phase 1** — skeleton: design tokens, ScanForm, ReportView + ScoreGauge rendering a mock teardown
- [x] **Phase 2** — live scrape (`lib/scrape.ts`) → prompt (`lib/prompt.ts`) → Claude (`lib/anthropic.ts`) → `/api/analyze`
- [x] **Phase 3** — polish: print/PDF-friendly layout, empty/error copy

## Known v1 limitations

- Traffic numbers are LLM estimates, not real search volume (v2 seam: `lib/keywords.ts` backed by DataForSEO/Ahrefs).
- No persistence — reports are ephemeral (v2: Supabase `teardowns` table).
- [x] **Phase 4 — dashboard.** Teardowns persist to Supabase (`sentinal_teardowns` in the Web-ly project, RLS on / service-role only). `/dashboard` lists every scan (score, uplift, date) with view / re-scan / delete; saved reports live at `/report/[id]` with print support. Requires `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` — without them scans still run, they just aren't kept.
