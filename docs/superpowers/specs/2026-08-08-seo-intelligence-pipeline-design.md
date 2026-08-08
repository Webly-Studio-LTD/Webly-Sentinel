# SEO Intelligence Pipeline

**Date:** 2026-08-08
**Status:** Approved (Phases 1–2), Phase 3 deferred

## Problem

Sentinal's audit rules (`lib/audit.ts`, `lib/tech-audit.ts`) were written once and are static. SEO best practice and ranking-factor guidance shifts on a timescale of months, not years — an SEO specialist consulted for this project confirmed the field moves that fast. Without a way to keep guidance current, Sentinal's audits and teardowns will silently drift out of date.

## Goals

- Keep a living reference of current SEO best practice, sourced from SEMrush's blog and Search Engine Journal.
- Automatically bring web-ly.co.uk into line with that guidance, with a safe rollback path.
- No new dependency on Sentinal's own Anthropic API credits (a pre-existing, unresolved gap).
- No new product surface (DB tables, approval-queue UI) required to ship Phases 1–2.

## Non-goals (for now)

- Does not change Sentinal's existing site-rescan crons (`/api/cron/recheck`, `/api/cron/content`, `/api/cron/performance`) — untouched, out of scope.
- Does not build a client-facing SEO news feed (considered, explicitly deferred in favour of this).
- Does not touch `lib/audit.ts`/`lib/tech-audit.ts` code — Phase 2 changes the live site directly, not Sentinal's check logic.
- Phase 3 (Beacon-gated approval) is designed at a high level below but explicitly **not built** in this pass.

## Architecture

Two independent Claude Code scheduled cloud agents ("routines"), created via the `schedule` skill, both running on the user's Claude subscription (no `ANTHROPIC_API_KEY`) with existing `gh`/GitHub push auth. Both run **daily**.

```
[SEMrush blog]  [Search Engine Journal]
        \            /
         v          v
      ┌───────────────────┐
      │  Rules routine     │  daily
      │  (reads sources)   │
      └─────────┬──────────┘
                │ commits + pushes to main
                v
      docs/seo-rules.md          (webly-sentinal repo)
      seo-intel/state.json       (cursor: last-checked date per source)
                │
                │ read each day
                v
      ┌───────────────────┐
      │  Site-check routine│  daily, offset after Rules routine
      │  (web-ly.co.uk)    │
      └─────────┬──────────┘
                │ compares live site against docs/seo-rules.md
                v
       applies changes via existing git-apply path:
       commit + push to ~/code/Web-ly → origin/main → Vercel auto-deploy
```

### Rules routine (daily)

- On first run: looks back 3 months across both sources. Subsequent runs: reads `seo-intel/state.json` for the last-checked date per source, only considers newer posts.
- For each new post relevant to on-page/technical SEO: adds/updates an entry in `docs/seo-rules.md` (source, date, URL, the practice, why it matters). Explicitly instructed to extract SEO practice, not vendor-tool recommendations (SEMrush's blog promotes its own product).
- Updates `seo-intel/state.json`, commits, pushes directly to `main` — a markdown doc, not executable, safe to land without review.
- Most days will find nothing new; that's expected and fine.

### Site-check routine (daily, offset after Rules routine)

- Scope: **web-ly.co.uk only** for now (explicitly a test case). Extending to all rows in `sentinal_sites` is a future widening of a loop, not a redesign.
- Reads current `docs/seo-rules.md`, fetches the live site, determines what concrete changes would bring it into better alignment.
- **Auto-applies** — no approval gate in this phase. Uses the exact mechanism Sentinal's own change engine already uses for other change types: commit to `~/code/Web-ly`, push to `origin/main`, Vercel auto-deploys. Every applied change is a normal git commit — reverting a bad one is `git revert`, the same safety net Sentinal's `webly-channel.ts` already relies on.
- Runs on the user's Claude subscription — this is an LLM judgment call (not a deterministic check), and deliberately does **not** route through Sentinal's own `ANTHROPIC_API_KEY`/CLI-fallback, sidestepping the credits gap entirely.

## Phase 3 (deferred): Beacon-gated approval

Instead of auto-applying, the Site-check routine would hold a proposed change as pending and wait for approval via Beacon before applying it. Confirmed feasible: a scheduled routine can check external state on each run (query Supabase, check GitHub PR status, read a Beacon record's approval flag) — so a propose → notify → check-approval-next-run → apply loop is architecturally sound.

**Blocked on, not started:**
- Beacon has never been submitted to TestFlight (still build 1, local-dev-only).
- Beacon's push delivery is flagged in its own docs as untested end-to-end ("Phase 4... infrastructure ready but untested").
- Beacon only supports passive push alerts today — an "approve/reject from notification" action doesn't exist yet and would need building.

This phase is picked up once Beacon itself has shipped a working build to the user's phone with verified push delivery — not part of this implementation pass.

## Data flow / storage

- `docs/seo-rules.md` — the living rules document, git-tracked.
- `seo-intel/state.json` — Rules routine's per-source cursor.
- No new Supabase tables, no new environment variables, no new Vercel routes.
- Site-check routine writes only to `~/code/Web-ly` (existing local clone, already the `git_repo_path` for web-ly.co.uk in Sentinal's own config) and pushes to the same `origin/main` Sentinal's write channel already uses.

## Error handling

- If the Rules routine fails mid-run, it simply doesn't advance `state.json` for the affected source — next day's run re-checks from the same cursor.
- If the Site-check routine finds nothing to change, it does nothing that day — no commit.
- Both routines are scoped to their own repo paths; neither touches Supabase credentials or Sentinal's deployed environment config.
- Bad auto-applied changes are recoverable via `git revert` on `~/code/Web-ly`, exactly as Sentinal's existing change-apply mechanism already handles reverts.

## Open risks

- **Judgment quality**: whether a blog post implies a real practice change, and whether a proposed site edit is actually correct, are both subjective LLM calls with no human review in Phases 1–2 (the user's explicit choice — auto-apply, no gate yet). The mitigation is git history + revert, not prevention.
- **Vendor bias**: SEMrush's blog has commercial incentive to promote SEMrush tooling; the Rules routine's prompt must explicitly filter for SEO practice, not tool endorsements.
- **Daily cadence with weekly-ish source cadence**: most days will be no-ops for the Rules routine. Accepted — the user confirmed daily for both routines despite this.
