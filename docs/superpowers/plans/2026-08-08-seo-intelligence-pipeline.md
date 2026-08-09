# SEO Intelligence Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up two daily Claude Code scheduled routines that keep Sentinel's SEO guidance current and automatically bring web-ly.co.uk into line with it.

**Architecture:** A "Rules routine" reads SEMrush's blog and Search Engine Journal daily and maintains a living `docs/seo-rules.md` in the webly-sentinel repo. A "Site-check routine" reads that document daily and auto-applies matching changes directly to the `~/code/Web-ly` clone, which Vercel already auto-deploys on push. Both run on the `schedule` skill's cron infrastructure, on the user's Claude subscription — no Anthropic API key anywhere in this feature.

**Tech Stack:** Claude Code scheduled cloud agents (`schedule` skill / cron), git, GitHub (`adminwebly-jpg/webly-sentinel`, `adminwebly-jpg/Web-ly` — confirm remote), existing Vercel auto-deploy.

## Global Constraints

- No `ANTHROPIC_API_KEY` or Sentinel API credits used anywhere in this feature — both routines run on the user's Claude subscription.
- No new Supabase tables, environment variables, or Vercel routes.
- Site-check routine scope is **web-ly.co.uk only** — do not generalize to other `sentinel_sites` in this pass.
- Both routines run **daily**.
- Site-check auto-applies with no approval gate (explicit user choice) — safety net is `git revert`, not a review step.
- Beacon notifications/approval (Phase 3) are explicitly **out of scope** for this plan — do not build any Beacon integration.

---

### Task 1: Scaffold the seo-intel state and rules doc

**Files:**
- Create: `~/code/webly-sentinel/seo-intel/state.json`
- Create: `~/code/webly-sentinel/docs/seo-rules.md`

**Interfaces:**
- Produces: `state.json` shape `{"semrush": "<ISO date or null>", "searchenginejournal": "<ISO date or null>"}` — the Rules routine (Task 2) reads and writes this.
- Produces: `docs/seo-rules.md` structure — an intro paragraph followed by `## <Month Year>` sections containing dated entries. The Site-check routine (Task 4) reads this file as-is; no other parsing contract needed since both routines are LLM-driven, not code that parses a schema.

- [ ] **Step 1: Create the state file**

```bash
cd ~/code/webly-sentinel
mkdir -p seo-intel
cat > seo-intel/state.json <<'EOF'
{
  "semrush": null,
  "searchenginejournal": null
}
EOF
```

- [ ] **Step 2: Create the rules doc skeleton**

```bash
cat > docs/seo-rules.md <<'EOF'
# SEO Rules

Auto-maintained living reference of current SEO best practice, sourced daily from the SEMrush blog and Search Engine Journal. Each entry cites its source and date. This document is read by Sentinel's Site-Check routine to decide what changes to make to web-ly.co.uk — treat entries here as the current source of truth for on-page/technical SEO practice.

EOF
```

- [ ] **Step 3: Verify and commit**

```bash
cd ~/code/webly-sentinel
git status --short   # expect seo-intel/state.json and docs/seo-rules.md as new files
git add seo-intel/state.json docs/seo-rules.md
git commit -m "seo-rules: scaffold state file and rules doc"
git push origin main
```

Expected: push succeeds, files visible on `github.com/adminwebly-jpg/webly-sentinel`.

---

### Task 2: Create and register the Rules routine

**Files:**
- None created directly by this task — it registers a scheduled cloud agent via the `schedule` skill. The routine's own runs modify `seo-intel/state.json` and `docs/seo-rules.md` (from Task 1).

**Interfaces:**
- Consumes: `seo-intel/state.json` shape from Task 1.
- Produces: daily commits to `docs/seo-rules.md` that Task 4's Site-check routine reads.

- [ ] **Step 1: Invoke the schedule skill to create the routine**

Run `/schedule` (or `Skill("schedule", ...)`) to create a new daily cron routine named `sentinel-seo-rules` with this exact prompt:

```
You are the SEO Rules routine for Sentinel, running daily as a scheduled Claude Code agent.

Repo: clone/pull https://github.com/adminwebly-jpg/webly-sentinel at ~/code/webly-sentinel (pull latest origin/main first).

1. Read ~/code/webly-sentinel/seo-intel/state.json. Null values mean first run — use a lookback of 3 months from today for that source.
2. Check for posts published since the recorded cursor (or within the 3-month lookback on first run) on:
   - SEMrush blog: https://www.semrush.com/blog/
   - Search Engine Journal: https://www.searchenginejournal.com/
3. For each new post relevant to on-page or technical SEO practice — skip PPC, social media, and posts that are primarily promoting SEMrush's own tools rather than describing a practice — extract: source name, title, URL, publish date, a 2-3 sentence summary of the guidance, and why it might affect what a website should do.
4. Add a dated entry for each to ~/code/webly-sentinel/docs/seo-rules.md, grouped under a "## <Month Year>" heading matching its publish date. Append new headings/entries; don't rewrite existing ones.
5. Update seo-intel/state.json with today's date as the new cursor for each source you checked.
6. Commit with message "seo-rules: daily update <YYYY-MM-DD>" and push to origin/main. Do this even if you found nothing new (the cursor update alone is still a valid commit).
7. Only ever modify files under seo-intel/ and docs/seo-rules.md in this repo. Touch nothing else.
```

Cadence: daily, any time before the Site-check routine's scheduled time (Task 4 will be scheduled ~2 hours after this one).

- [ ] **Step 2: Trigger one manual run and verify**

Use the schedule skill's run-now capability (or trigger the routine's first scheduled run) and confirm:

```bash
cd ~/code/webly-sentinel && git pull origin main
cat seo-intel/state.json   # both dates should now be populated (today's date)
cat docs/seo-rules.md      # should contain at least one dated entry from the last 3 months, or a clear "nothing found" is NOT expected — 3 months of two active blogs should yield entries
git log --oneline -3       # top commit should be the "seo-rules: daily update ..." commit
```

Expected: `docs/seo-rules.md` has real entries with source/URL/date, `state.json` has two non-null dates, commit is on `origin/main`.

---

### Task 3: Create and register the Site-check routine

**Files:**
- None created directly — registers a second scheduled cloud agent. Its runs modify files under `~/code/Web-ly` (the existing local clone of the live site, already Sentinel's `git_repo_path` for web-ly.co.uk).

**Interfaces:**
- Consumes: `docs/seo-rules.md` from Task 2's routine.
- Produces: commits to `~/code/Web-ly` pushed to `origin/main`, which the site's existing Vercel project auto-deploys — no new deploy mechanism needed.

- [ ] **Step 1: Confirm the local site clone is current**

```bash
cd ~/code/Web-ly
git status --short   # expect clean
git pull --ff-only origin main
```

If this is not clean or fails to fast-forward, stop and resolve before proceeding — the Site-check routine assumes a clean, up-to-date starting point each run.

- [ ] **Step 2: Invoke the schedule skill to create the routine**

Create a second daily cron routine named `sentinel-site-check` with this exact prompt:

```
You are the Site-Check routine for Sentinel, running daily (scheduled after the sentinel-seo-rules routine) as a scheduled Claude Code agent.

1. Pull latest origin/main in ~/code/webly-sentinel and read docs/seo-rules.md for current SEO guidance.
2. Pull latest origin/main in ~/code/Web-ly — this is the live web-ly.co.uk site's local clone.
3. Review the site's content in ~/code/Web-ly against the rules in docs/seo-rules.md. Identify concrete, specific changes to existing HTML/content that would bring the site into better alignment with a rule — e.g. a title-length or meta-description rule a specific page violates, a missing recommended tag, an outdated pattern a rule now advises against.
4. Only act on changes you are confident are correct and low-risk: text, meta tags, and small structural HTML edits. Do not redesign pages, remove existing content or sections, or make changes not grounded in a specific entry in docs/seo-rules.md.
5. Apply each change directly to the relevant file(s) in ~/code/Web-ly.
6. Commit each logically distinct change separately, with a message referencing the rule, e.g. "seo: <page> — <short rule summary> (per docs/seo-rules.md, <rule date>)".
7. Push all commits to origin/main (this triggers the site's existing Vercel auto-deploy — no separate deploy step needed).
8. If there is nothing to change today, make no commit.
9. Only ever modify files inside ~/code/Web-ly. Never modify webly-sentinel, and never touch Supabase credentials or environment config.
```

Cadence: daily, scheduled ~2 hours after `sentinel-seo-rules` to ensure that day's rules updates have landed first.

- [ ] **Step 3: Trigger one manual run and verify**

```bash
cd ~/code/Web-ly
git pull origin main
git log --oneline -5   # look for any new "seo: ..." commits from this run
```

Then check the live site:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://www.web-ly.co.uk
```

Expected: `200`. If commits were made, spot-check the changed page(s) on the live site match what was committed (Vercel deploy typically completes within a couple of minutes of the push).

- [ ] **Step 4: Verify the revert path works**

Pick any one commit the routine made (or make a trivial test commit if it made none on the first run) and confirm revert is clean:

```bash
cd ~/code/Web-ly
git revert --no-edit <commit-sha>
git push origin main
```

Expected: revert commit pushes cleanly, site redeploys to the prior state. This confirms the safety net this whole design relies on actually works before relying on it in production.

---

### Task 4: Document Phase 3 status and hand off

**Files:**
- Modify: `~/code/webly-sentinel/docs/superpowers/specs/2026-08-08-seo-intelligence-pipeline-design.md` (already exists — just confirm it still matches what was built; update only if Tasks 1-3 deviated from it)

**Interfaces:** None — this is a documentation-only task.

- [ ] **Step 1: Confirm the spec matches reality**

Read `docs/superpowers/specs/2026-08-08-seo-intelligence-pipeline-design.md` and check the "Architecture" section still matches what Tasks 1-3 actually built (routine names, cadence, file paths). If anything drifted during implementation, update the spec to match — the spec should always describe the system as-built.

- [ ] **Step 2: Commit any spec corrections**

```bash
cd ~/code/webly-sentinel
git add docs/superpowers/specs/2026-08-08-seo-intelligence-pipeline-design.md
git commit -m "docs: reconcile SEO pipeline spec with as-built routines"
git push origin main
```

(Skip this commit entirely if no corrections were needed.)

Phase 3 (Beacon-gated approval) remains explicitly deferred — no task in this plan touches Beacon. It's blocked on a separate, unrelated project: getting Beacon to TestFlight, verifying push delivery end-to-end, and building an approve/reject action into a notification (Beacon currently only supports passive alerts).
