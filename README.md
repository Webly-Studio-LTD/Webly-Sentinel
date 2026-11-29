# Webly Sentinel

> **Data:** since 29 Nov 2026 Sentinel's data is JSON files in the private repo `Webly-Studio-LTD/sentinel-data`, not Supabase. The Supabase notes below are history. See [docs/data-on-github.md](docs/data-on-github.md).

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
- [x] **Phase 4 — dashboard.** Teardowns persist to Supabase (`sentinel_teardowns` in the Web-ly project, RLS on / service-role only). `/dashboard` lists every scan (score, uplift, date) with view / re-scan / delete; saved reports live at `/report/[id]` with print support. Requires `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` — without them scans still run, they just aren't kept.

## v3 — the agency console (built overnight, all 6 phases)

`/console` — multi-site SEO platform per SENTINEL_BUILD.md v3:

- **P1 shell** — dark nav rail, radar mark, per-site sections, site switcher
- **P2 auth + teardowns** — Supabase operator login (`/console/login`, your Webly admin account), add-site flow runs a live teardown and seeds the brand profile (editable in *Your site*)
- **P3 GSC dashboard** — per-site simplified view (plain-English labels, lead sentence, "Page N · climbing"), pro-view toggle, property connect in Settings (service account), daily snapshots
- **P4 write path** — *Propose fixes* (title/meta rewrites with diffs) → Approvals queue → master lock (typed-domain confirm to disable) → pull-model WordPress plugin (`wordpress-plugin/sentinel-connector/`) applies approved changes and reports back; one-click revert; ≤10 open changes per site; auto-mode kill switch
- **P5 internal linking** — ≤25-page crawler, orphan detection, link insertions proposed as diffed changes
- **P6 content** — brand-voice article drafts, queue-to-WordPress as gated content changes (always WP *drafts* — publishing stays human)

Tables: `sentinel_sites/brand/teardowns(site_id)/gsc_snapshots/issues/changes/drafts/settings` in the Web-ly Supabase project, service-role-only.
