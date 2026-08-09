# Sentinel Spelling Rename Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Standardize the product's name from the misspelling "Sentinal" to the correct, established brand spelling "Sentinel" everywhere it appears — Supabase tables, the webly-sentinel Next.js app, its Vercel env vars, the WordPress connector plugin, the GitHub repo, the two Sentinel cloud routines, and the Web-ly site (live `/sentinel` page, assets, and the 5000-line client-dashboard.html) — with zero data loss and zero broken production surfaces.

**Architecture:** A mechanical, case-preserving text substitution (`sentinal`→`sentinel`, `Sentinal`→`Sentinel`, `SENTINAL`→`SENTINEL`) covers the overwhelming majority of ~270 references across two repos, because the misspelling is a single consistent letter swap with no semantic ambiguity. The few non-mechanical pieces — the live Supabase tables holding real lead/teardown data, the live public `/sentinel` URL, the GitHub repo name, and the two scheduled cloud routines created earlier today — get their own explicit, ordered tasks so nothing is unreachable mid-migration.

**Tech Stack:** Next.js 14 (webly-sentinel), static HTML/Tailwind (Web-ly), Supabase Postgres (project `ylyzzukmqbptolcdlwna`, "Web-ly"), Vercel (two separate projects: `webly-sentinel` and Web-ly's), GitHub (`adminwebly-jpg/webly-sentinel`, `adminwebly-jpg/Web-ly`), `gh` CLI and `vercel` CLI (both already authenticated on this machine as `adminwebly-jpg`).

## Global Constraints

- Standardize on **Sentinel** (correct spelling, already the established brand per the vault). Every reference to "Sentinal"/"SENTINAL"/"sentinal" becomes "Sentinel"/"SENTINEL"/"sentinel" respectively — same case pattern, only the vowel changes.
- **Work happens directly on `master` (webly-sentinel) and `main` (Web-ly)** — not an isolated worktree. Most tasks mutate shared external state (Supabase, GitHub, Vercel env vars) that worktree isolation cannot help with anyway, so isolating only the two pure-code tasks would add ceremony without safety benefit. Confirm this with the human partner before Task 1 — it is a deviation from subagent-driven-development's default worktree setup and needs explicit consent per that skill.
- **Preserve all existing row data** in the 14 `sentinel_*` Supabase tables. Renames only — `sentinel_teardowns` (5 rows) and `sentinel_leads` (4 rows) hold real prospect data from the live free-teardown widget; every other `sentinel_*` table currently has 0 rows. Never touch `beacon_*`, `webly_*`, `portal_*`, `gsc_*`, `profiles`, `templates`, or `messages` — out of scope.
- **No test suite exists in either repo.** Verification is `npm run build` (webly-sentinel), `grep -ri sentinel` returning zero hits per repo (excluding `node_modules`, `.next`, `.git`), and manual `curl` checks for redirects and API endpoints.
- **Sequencing is load-bearing:** Supabase tables rename → Vercel env vars added (old kept alongside, temporarily) → code rename committed and deployed → deployed app verified working → old Vercel env vars removed → GitHub repo renamed → the two `sentinel-seo-rules`/`sentinel-site-check` cloud routines' configs updated to match → Web-ly rename, asset rename, and `/sentinal → /sentinel` redirect → vault and memory bookkeeping. Doing these out of order breaks production in the gap (e.g. renaming env vars after deploying code that expects the new names).
- **The Vercel project itself keeps its current name/domain** (`webly-sentinal.vercel.app`) — out of scope for this pass. Vercel CLI has no reliable rename-project command, and the domain is not customer-facing brand surface (it's an internal API host hardcoded once, in Web-ly's `free-audit.html`, which is left untouched). Note this residual inconsistency in the final task; don't attempt to fix it here.
- **The `/sentinal → /sentinel` redirect must be `"permanent": true`** (301) — this is an SEO product; a temporary redirect on its own site would be an obvious embarrassment, and 301 correctly passes any existing link equity/bookmarks.
- Cloud routine IDs for reference: `sentinel-seo-rules` = `trig_01NZijgjm52LUmaTNUqQDrLS`, `sentinel-site-check` = `trig_019yDSUbtTMhxP6Tktj4GMtq`.

---

### Task 1: Rename the 14 Supabase tables

**Files:** None — this is a database migration via the `mcp__supabase__apply_migration` tool against project `ylyzzukmqbptolcdlwna`.

**Interfaces:**
- Produces: 14 renamed tables that Task 3's code changes will reference by their new names. RLS policies, indexes, and foreign keys attached to each table survive a `RENAME TO` in Postgres automatically — no need to recreate them.

- [ ] **Step 1: Record current row counts for later verification**

Run via `mcp__supabase__execute_sql` (project_id `ylyzzukmqbptolcdlwna`):

```sql
select 'sentinel_teardowns' as t, count(*) from public.sentinel_teardowns
union all select 'sentinel_leads', count(*) from public.sentinel_leads
union all select 'sentinel_sites', count(*) from public.sentinel_sites
union all select 'sentinel_brand', count(*) from public.sentinel_brand
union all select 'sentinel_gsc_snapshots', count(*) from public.sentinel_gsc_snapshots
union all select 'sentinel_issues', count(*) from public.sentinel_issues
union all select 'sentinel_changes', count(*) from public.sentinel_changes
union all select 'sentinel_drafts', count(*) from public.sentinel_drafts
union all select 'sentinel_settings', count(*) from public.sentinel_settings
union all select 'sentinel_site_clients', count(*) from public.sentinel_site_clients
union all select 'sentinel_tasks', count(*) from public.sentinel_tasks
union all select 'sentinel_performance', count(*) from public.sentinel_performance
union all select 'sentinel_ai_visibility', count(*) from public.sentinel_ai_visibility
union all select 'sentinel_tech_audit', count(*) from public.sentinel_tech_audit;
```

Expected (as of 2026-08-09, before this migration): `sentinel_teardowns`=5, `sentinel_leads`=4, all 12 others=0. Note the actual output — this is what Step 3 must match after rename.

- [ ] **Step 2: Apply the rename migration**

Run via `mcp__supabase__apply_migration` (project_id `ylyzzukmqbptolcdlwna`, name `rename_sentinel_to_sentinel_tables`):

```sql
alter table public.sentinel_teardowns rename to sentinel_teardowns;
alter table public.sentinel_leads rename to sentinel_leads;
alter table public.sentinel_sites rename to sentinel_sites;
alter table public.sentinel_brand rename to sentinel_brand;
alter table public.sentinel_gsc_snapshots rename to sentinel_gsc_snapshots;
alter table public.sentinel_issues rename to sentinel_issues;
alter table public.sentinel_changes rename to sentinel_changes;
alter table public.sentinel_drafts rename to sentinel_drafts;
alter table public.sentinel_settings rename to sentinel_settings;
alter table public.sentinel_site_clients rename to sentinel_site_clients;
alter table public.sentinel_tasks rename to sentinel_tasks;
alter table public.sentinel_performance rename to sentinel_performance;
alter table public.sentinel_ai_visibility rename to sentinel_ai_visibility;
alter table public.sentinel_tech_audit rename to sentinel_tech_audit;
```

- [ ] **Step 3: Verify row counts survived and old names are gone**

Run via `mcp__supabase__execute_sql`:

```sql
select table_name from information_schema.tables
where table_schema = 'public' and table_name like 'sentin%'
order by table_name;
```

Expected: 14 rows, all named `sentinel_*` — zero rows named `sentinel_*`. Then re-run the Step 1 count query with `sentinel_` prefixes substituted for `sentinel_`; every count must match Step 1's recorded values exactly (especially `sentinel_teardowns`=5, `sentinel_leads`=4 — any mismatch means data loss and must be investigated before continuing to Task 2).

- [ ] **Step 4: Check for advisors/lint issues introduced**

Run `mcp__supabase__get_advisors` (project_id `ylyzzukmqbptolcdlwna`, type `security`) and confirm no new findings reference the renamed tables (RLS should carry over automatically, but confirm).

---

### Task 2: Add renamed Vercel environment variables (keep old ones alongside for now)

**Files:** None — Vercel project env var config for the `webly-sentinel` project (`prj_nBUhZSa4V1lxoPgPxyC556s2887B`), via the `vercel` CLI (already authenticated as `adminwebly-jpg`).

**Interfaces:**
- Consumes: current values of `SENTINEL_ADMIN_PASSWORD`, `SENTINEL_API_KEY`, `SENTINEL_DEV_OPERATOR_ID` from the live Vercel project.
- Produces: `SENTINEL_ADMIN_PASSWORD`, `SENTINEL_API_KEY`, `SENTINEL_DEV_OPERATOR_ID` set to the same values, available to Task 3's renamed code once deployed. Old `SENTINEL_*` vars are deliberately left in place until Task 4 confirms the new deploy works — removing them now would break the currently-live deployment, which still reads the old names.

- [ ] **Step 1: Pull current production env values into a local temp file (not committed)**

```bash
cd ~/code/webly-sentinel
vercel env pull .env.vercel-production.tmp --environment production --yes
grep '^SENTINEL_' .env.vercel-production.tmp
```

Expected: three lines, `SENTINEL_ADMIN_PASSWORD=...`, `SENTINEL_API_KEY=...`, `SENTINEL_DEV_OPERATOR_ID=...` (or a subset — `SENTINEL_DEV_OPERATOR_ID` may not be set in production since its own code comment says it's dev-only).

- [ ] **Step 2: Add the new-named vars with the same values**

For each `SENTINEL_X=value` line found in Step 1, run (this prompts for the value on stdin — pipe it):

```bash
echo -n "<value-of-SENTINEL_ADMIN_PASSWORD>" | vercel env add SENTINEL_ADMIN_PASSWORD production
echo -n "<value-of-SENTINEL_API_KEY>" | vercel env add SENTINEL_API_KEY production
```

Only add `SENTINEL_DEV_OPERATOR_ID` if Step 1 actually found a production value for `SENTINEL_DEV_OPERATOR_ID` — it's expected to be dev-only and likely absent in production.

- [ ] **Step 3: Verify both old and new vars are now present**

```bash
vercel env ls production
```

Expected: both `SENTINEL_ADMIN_PASSWORD`/`SENTINEL_API_KEY` and `SENTINEL_ADMIN_PASSWORD`/`SENTINEL_API_KEY` listed.

- [ ] **Step 4: Delete the local temp file**

```bash
rm ~/code/webly-sentinel/.env.vercel-production.tmp
```

---

### Task 3: Rename all code, config, docs, and the WordPress plugin in webly-sentinel

**Files:**
- Modify (mechanical rename, case-preserving `sentinel→sentinel`/`Sentinel→Sentinel`/`SENTINEL→SENTINEL`): every file `grep -rli "sentinel"` finds under `~/code/webly-sentinel` excluding `node_modules`, `.next`, `.git` — as of this plan's writing that's: `app/api/console/sites/[siteId]/drafts/[draftId]/queue/route.ts`, `app/api/console/sites/[siteId]/settings/route.ts`, `app/api/login/route.ts`, `app/api/plugin/poll/route.ts`, `app/console/add-site/page.tsx`, `app/console/layout.tsx`, `app/console/login/page.tsx`, `app/console/page.tsx`, `app/console/sites/[siteId]/tasks/page.tsx`, `app/dashboard/page.tsx`, `app/globals.css`, `app/layout.tsx`, `app/login/page.tsx`, `app/page.tsx`, `app/portal/layout.tsx`, `app/portal/login/page.tsx`, `app/portal/page.tsx`, `app/portal/sites/[siteId]/tasks/page.tsx`, `app/portal/sites/[siteId]/teardown/page.tsx`, `app/search/page.tsx`, `components/ActivityFeed.tsx`, `components/console/SettingsPanel.tsx`, `components/ReportView.tsx`, `docs/seo-rules.md`, `docs/superpowers/plans/2026-08-08-seo-intelligence-pipeline.md`, `docs/superpowers/specs/2026-08-08-seo-intelligence-pipeline-design.md`, `lib/activity.ts`, `lib/auth.ts`, `lib/blog-scheduler.ts`, `lib/console-db.ts`, `lib/db.ts`, `lib/portal-helpers.ts`, `lib/supabase/server.ts`, `lib/types.ts`, `lib/webly-channel.ts`, `middleware.ts`, `package.json`, `README.md`, `tailwind.config.ts`.
- Rename (file/directory moves): `wordpress-plugin/sentinal-connector/` → `wordpress-plugin/sentinel-connector/`; `wordpress-plugin/sentinel-connector/sentinal-connector.php` → `wordpress-plugin/sentinel-connector/sentinel-connector.php`.
- Modify: `.env.local` and `.env.example` — rename the three `SENTINEL_*` var names to `SENTINEL_*` (values in `.env.local` unchanged, since Task 2 already made the same values available under the new names in Vercel; local dev now reads the new name too).

**Interfaces:**
- Consumes: the 14 renamed Supabase table names from Task 1 (this task's `.from("sentinel_...")` calls become `.from("sentinel_...")`, matching what now actually exists in the database), and the `SENTINEL_*` env vars added in Task 2.
- Produces: a fully "Sentinel"-spelled codebase that Task 4 deploys.

- [ ] **Step 1: Do the mechanical case-preserving replace across the whole repo**

```bash
cd ~/code/webly-sentinel
grep -rlZ "sentinel\|Sentinel\|SENTINEL" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.md" --include="*.json" --include="*.css" --include="*.php" . --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git \
  | xargs -0 sed -i '' -e 's/SENTINEL/SENTINEL/g' -e 's/Sentinel/Sentinel/g' -e 's/sentinel/sentinel/g'
```

- [ ] **Step 2: Rename the WordPress plugin directory and file**

```bash
git mv wordpress-plugin/sentinel-connector wordpress-plugin/sentinel-connector
git mv wordpress-plugin/sentinel-connector/sentinel-connector.php wordpress-plugin/sentinel-connector/sentinel-connector.php
```

(The second `git mv` renames the file itself; its *contents* were already fixed by Step 1's sed pass, which ran before this directory move — re-run `grep -ri sentinel wordpress-plugin/` after this step to confirm the plugin's PHP class name, option names, cron hook, and menu slug all now say `sentinel`.)

- [ ] **Step 3: Rename `package.json`'s own package name**

Already handled by Step 1's sed pass (`"name": "webly-sentinel"` → `"name": "webly-sentinel"`) — this step is just verification:

```bash
grep '"name"' package.json
```

Expected: `"name": "webly-sentinel",`

- [ ] **Step 4: Rename the three env var names in `.env.local` and `.env.example`**

```bash
sed -i '' -e 's/SENTINEL_ADMIN_PASSWORD/SENTINEL_ADMIN_PASSWORD/g' \
          -e 's/SENTINEL_API_KEY/SENTINEL_API_KEY/g' \
          -e 's/SENTINEL_DEV_OPERATOR_ID/SENTINEL_DEV_OPERATOR_ID/g' \
          .env.local .env.example
```

- [ ] **Step 5: Confirm zero remaining "sentinel" references**

```bash
grep -rli "sentinel" . --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git
```

Expected: no output. If `package-lock.json` still shows a match, regenerate it: `rm package-lock.json && npm install` (safe — it only records the package's own name, not a real dependency).

- [ ] **Step 6: Build to confirm nothing broke**

```bash
npm run build
```

Expected: build succeeds with no type errors. (Next.js route folders like `app/console/`, `app/portal/` don't contain the string "sentinel" in their path, so no route folders need renaming — only the `.env` var names, the WordPress plugin path, and in-file text/table-name/identifier references changed.)

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "$(cat <<'EOF'
Rename Sentinel to Sentinel throughout

Sentinel was always a typo — Sentinel is the established brand
(wordmark, vault decision). Renames Supabase table references, the
WordPress connector plugin, package name, env var names, and all UI
text/comments/docs to match. Supabase tables themselves were renamed
in a prior migration; Vercel env vars were added under the new names
ahead of this deploy so nothing breaks mid-cutover.
EOF
)"
```

---

### Task 4: Deploy, verify, then remove the old Vercel env vars

**Files:** None — deployment and Vercel env var cleanup.

**Interfaces:**
- Consumes: the commit from Task 3, the `SENTINEL_*` env vars from Task 2.
- Produces: a live deployment running entirely on the new names, with the old `SENTINEL_*` env vars removed.

- [ ] **Step 1: Deploy to production**

```bash
cd ~/code/webly-sentinel
vercel --prod
```

Expected: deploy succeeds; note the deployment URL it prints (should still resolve at `webly-sentinal.vercel.app` per this plan's decision to leave the Vercel project name alone).

- [ ] **Step 2: Verify the live app works end-to-end**

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://webly-sentinal.vercel.app/
curl -s -o /dev/null -w "%{http_code}\n" https://webly-sentinal.vercel.app/console/login
curl -s -o /dev/null -w "%{http_code}\n" https://webly-sentinal.vercel.app/api/free-teardown -X OPTIONS
```

Expected: all `200` (or `405`/`204` for the OPTIONS check on an API route that doesn't support it — the point is confirming the route resolves at all, not a 500 or a build-time crash). If anything 500s, the deployed code is likely still hitting old table names or the `SENTINEL_*` env vars aren't actually set — stop and diagnose before Step 3.

- [ ] **Step 3: Remove the old `SENTINEL_*` Vercel env vars**

```bash
vercel env rm SENTINEL_ADMIN_PASSWORD production --yes
vercel env rm SENTINEL_API_KEY production --yes
```

(Only run the `SENTINEL_DEV_OPERATOR_ID` removal if Task 2 Step 2 found and added it — it's dev-only and likely was never in production.)

- [ ] **Step 4: Final verification**

```bash
vercel env ls production | grep SENTINEL
```

Expected: no output — only `SENTINEL_*` names remain.

---

### Task 5: Rename the GitHub repo and update the two cloud routines

**Files:**
- Local directory rename: `~/code/webly-sentinel` → `~/code/webly-sentinel`.

**Interfaces:**
- Consumes: the completed, deployed rename from Tasks 1-4.
- Produces: a renamed GitHub repo, a local checkout at the new path pointing at it, and both `RemoteTrigger` routines (`sentinel-seo-rules`, `sentinel-site-check`) updated to check out and reference the new repo name and spelling.

- [ ] **Step 1: Rename the GitHub repo**

```bash
gh repo rename webly-sentinel --repo adminwebly-jpg/webly-sentinel
```

GitHub keeps the old URL as a redirect for git operations indefinitely, so nothing that still has the old clone URL cached (including, briefly, this plan's own earlier steps) breaks immediately — but everything below should still be updated to the new name for clarity.

- [ ] **Step 2: Rename the local directory and re-point its remote**

```bash
cd ~/code
mv webly-sentinel webly-sentinel
cd webly-sentinel
git remote set-url origin https://github.com/adminwebly-jpg/webly-sentinel.git
git remote -v
```

Expected: both fetch and push URLs show `webly-sentinel.git`.

- [ ] **Step 3: Update the `sentinel-seo-rules` routine's repo URL and prompt text**

Use `RemoteTrigger` with `action: "update"`, `trigger_id: "trig_01NZijgjm52LUmaTNUqQDrLS"`. Keep every other field from the routine's current config identical (fetch it first with `action: "get"` to copy forward `allowed_tools`, `model`, `environment_id`, and the rest of the prompt text verbatim) — change only:
- `job_config.ccr.session_context.sources[0].git_repository.url` → `"https://github.com/adminwebly-jpg/webly-sentinel"`
- Within the prompt text, `"The webly-sentinel repo is already checked out..."` → `"The webly-sentinel repo is already checked out..."`, and `"push to origin/master"` stays as-is (branch name is unaffected by the repo rename).

- [ ] **Step 4: Update the `sentinel-site-check` routine's repo URLs and prompt text**

Same process, `trigger_id: "trig_019yDSUbtTMhxP6Tktj4GMtq"`. This routine has two `sources` entries — update the `webly-sentinel` one to `https://github.com/adminwebly-jpg/webly-sentinel`; leave the `Web-ly` source untouched. Update any prose in the prompt referring to "webly-sentinel" the same way.

- [ ] **Step 5: Verify both routines**

`RemoteTrigger` `action: "get"` on both trigger IDs; confirm the `sources` URLs read `webly-sentinel` (not `webly-sentinel`) and the routine names/cron/next-run are otherwise unchanged.

---

### Task 6: Rename the live `/sentinel` surface and all references in Web-ly

**Files:**
- Rename: `~/code/Web-ly/sentinel/` → `~/code/Web-ly/sentinel/` (contains `index.html`, `theme.css`).
- Rename: `~/code/Web-ly/assets/sentinal.webp` → `~/code/Web-ly/assets/sentinel.webp`; `~/code/Web-ly/assets/sentinal.jpg` → `~/code/Web-ly/assets/sentinel.jpg`.
- Modify (mechanical rename, case-preserving, same three-pattern sed as Task 3): `~/code/Web-ly/index.html`, `~/code/Web-ly/quote.html`, `~/code/Web-ly/tailwind.config.js`, `~/code/Web-ly/client-dashboard.html` (~80 references: element IDs like `rail-sentinel`, data attributes like `data-area="sentinel"`, function names like `renderSentinelUnit()`, object properties like `u.sentinel.sub`, and all UI text).
- Modify: `~/code/Web-ly/vercel.json` — add a redirect entry.
- Do NOT modify: `~/code/Web-ly/free-audit.html`'s `https://webly-sentinal.vercel.app/api/free-teardown` URL — per this plan's Global Constraints, the Vercel project keeps its current name, so this URL stays correct as-is.

**Interfaces:**
- Consumes: nothing from earlier tasks (Web-ly is a separate, static site — it doesn't call webly-sentinel's internal APIs except the one free-teardown URL explicitly excluded above).
- Produces: `web-ly.co.uk/sentinel` as the live page, `/sentinel` 301-redirecting to it, and a client-dashboard with zero remaining "Sentinel" references.

- [ ] **Step 1: Confirm the local clone is clean and current**

```bash
cd ~/code/Web-ly
git status --short
git pull --ff-only origin main
```

If not clean, stop and resolve first — there may be a pending unrelated change (a `.gitignore` edit was seen uncommitted earlier today; check with the user before proceeding if anything unexpected shows up).

- [ ] **Step 2: Rename the directory and asset files**

```bash
git mv sentinel sentinel
git mv assets/sentinel.webp assets/sentinel.webp
git mv assets/sentinel.jpg assets/sentinel.jpg
```

- [ ] **Step 3: Mechanical case-preserving replace across the remaining files**

```bash
sed -i '' -e 's/SENTINEL/SENTINEL/g' -e 's/Sentinel/Sentinel/g' -e 's/sentinel/sentinel/g' \
  index.html quote.html tailwind.config.js client-dashboard.html
```

Then manually restore the one intentional exception — re-check `free-audit.html` was NOT in this sed command (it wasn't listed above) and confirm it still reads `webly-sentinal.vercel.app`:

```bash
grep -o 'https://webly-sentin[a-z]*\.vercel\.app' free-audit.html
```

Expected: `https://webly-sentinal.vercel.app` (unchanged).

- [ ] **Step 4: Fix the asset paths and internal link inside the renamed page/files**

The sed pass in Step 3 already rewrote text mentions, but confirm the renamed directory's own internal references (e.g. `sentinel/index.html`'s link to `theme.css`, and `index.html`'s `href="/sentinel"` and `src="/assets/sentinel.webp"`) now point at the new paths:

```bash
grep -rn "sentinel" index.html sentinel/index.html sentinel/theme.css tailwind.config.js
```

Expected: no output (Step 3's sed already covers `index.html`'s href/src attributes and `tailwind.config.js`'s `"./sentinel/*.html"` content-glob, since those are plain-text occurrences of the string).

- [ ] **Step 5: Add the redirect to `vercel.json`**

Add this object to the existing `redirects` array (matching the file's existing style — see the `/seo-dashboard` entry already there):

```json
    {
      "source": "/sentinel",
      "destination": "/sentinel",
      "permanent": true
    },
```

- [ ] **Step 6: Confirm zero remaining "sentinel" references in the repo**

```bash
grep -rli "sentinel" . --exclude-dir=.git
```

Expected: no output.

- [ ] **Step 7: Commit and push**

```bash
git add -A
git commit -m "$(cat <<'EOF'
Rename Sentinel to Sentinel site-wide

Matches the webly-sentinel repo/Supabase rename done today. /sentinel
redirects (301) to /sentinel to preserve any existing links/bookmarks.
free-audit.html's webly-sentinal.vercel.app API URL is intentionally
unchanged — that Vercel project keeps its current name.
EOF
)"
git push origin main
```

- [ ] **Step 8: Verify the live redirect and new page**

Wait ~1-2 minutes for Vercel's deploy, then:

```bash
curl -s -o /dev/null -w "%{http_code} -> %{redirect_url}\n" -L https://www.web-ly.co.uk/sentinel
curl -s -o /dev/null -w "%{http_code}\n" https://www.web-ly.co.uk/sentinel
```

Expected: first command shows a redirect landing on `/sentinel` with a final `200`; second command alone returns `200`.

---

### Task 7: Vault and memory bookkeeping

**Files:**
- Modify: `~/code/webly-vault/02-Products/Sentinel/Sentinel-Decisions.md` (already has the open "Sentinel versus Sentinel" line from earlier today).
- Rename + modify: `/Users/home/.claude/projects/-Users-home/memory/webly-sentinel.md` → `webly-sentinel.md`.
- Modify: `/Users/home/.claude/projects/-Users-home/memory/MEMORY.md` (update the index line and its filename reference).
- Modify: `/Users/home/.claude/projects/-Users-home/memory/dell-project-server.md` (mentions "Sentinel" in a list of self-hosted services).

**Interfaces:** None — documentation/memory only, no code dependents.

- [ ] **Step 1: Resolve the open decision in the vault**

In `Sentinel-Decisions.md`, replace the line `- **Open:** "Sentinel" versus "Sentinel" — see [[Sentinel]]. Undecided, and it is visible to customers.` with:

```markdown
- **Resolved 2026-08-09: "Sentinel."** Supabase tables, the webly-sentinel (now webly-sentinel) repo, the WordPress connector plugin, Vercel env vars, and web-ly.co.uk's `/sentinel` page (now `/sentinel`, old URL 301s) were all renamed to match. The Vercel project's own name/domain (`webly-sentinal.vercel.app`) was deliberately left as-is — internal API host, not customer-facing brand surface.
```

Update the note's `updated:` frontmatter field to `2026-08-09` (if not already today's date from earlier edits) and add a one-line entry to `Sentinel-Log.md` under a `## 2026-08-09` heading (append to today's existing entry from the SEO pipeline work rather than duplicating the heading, if it's already there) noting the rename shipped.

- [ ] **Step 2: Commit and push the vault**

```bash
cd ~/code/webly-vault
git add 02-Products/Sentinel/Sentinel-Decisions.md 02-Products/Sentinel/Sentinel-Log.md
git commit -m "Sentinel: resolve Sentinel/Sentinel spelling decision"
git push
```

- [ ] **Step 3: Rename and update the memory file**

```bash
mv "/Users/home/.claude/projects/-Users-home/memory/webly-sentinel.md" "/Users/home/.claude/projects/-Users-home/memory/webly-sentinel.md"
```

Update its frontmatter `name:` field to `webly-sentinel` and its content to describe the current state (SEO teardown generator, correct "Sentinel" spelling now, repo renamed to `webly-sentinel`, Supabase tables renamed, SEO Intelligence Pipeline with two cloud routines).

- [ ] **Step 4: Update `MEMORY.md`'s index line**

Change the line `- [webly-sentinel](webly-sentinel.md) — SEO teardown generator ("Sentinel" spelling); raw-fetch Anthropic + claude-sonnet-5; Warden write-path out of scope` to reference `webly-sentinel.md` and drop the now-resolved spelling caveat, e.g.:

```markdown
- [webly-sentinel](webly-sentinel.md) — SEO teardown generator (renamed from "Sentinel" 2026-08-09); raw-fetch Anthropic + claude-sonnet-5; Warden write-path out of scope
```

- [ ] **Step 5: Fix the stray mention in `dell-project-server.md`**

```bash
sed -i '' 's/Sentinel/Sentinel/g' "/Users/home/.claude/projects/-Users-home/memory/dell-project-server.md"
```

---

## Residual known inconsistency (accepted, not a gap)

The Vercel project backing webly-sentinel keeps its original name and default domain, `webly-sentinal.vercel.app` — Vercel's CLI has no rename-project command, and this is an internal API host (hit once, from Web-ly's `free-audit.html`), not something a customer or prospect sees written out. If this ever needs fixing, it requires either the Vercel dashboard (project settings → rename, which may or may not move the default domain along with it) or provisioning a custom domain and deprecating the `.vercel.app` one — treat as a separate, low-priority follow-up, not part of this plan.
