# Sentinel's data is on GitHub

Since 29 Nov 2026 Sentinel keeps its data as JSON files in the private repo `Webly-Studio-LTD/sentinel-data`, cloned at `/Users/Shared/Webly/sentinel-data`. It used to be the `sentinel_*` tables in the Supabase project "Web-ly", which Supabase blocked for going over the free plan's data allowance. The old rows couldn't be exported, so the founders chose to start fresh.

## How it works

- `lib/store/file-db.ts` answers the same calls the code made on the Supabase client, so `lib/console-db.ts` and the rest didn't change. One table is one file.
- `lib/store/sync.ts`: every `scripts/sentinel.ts` command pulls the repo first and commits and pushes what it changed at the end. A failed push says `FAILED` and the commit goes up with the next run.
- `SENTINEL_DATA_DIR` points it somewhere else (the tests use a temporary folder).
- `job publish --live` replaced `scripts/auto-approve.mjs`: no local dev server, no database.

## What was rebuilt, and what wasn't

`scripts/seed-store.ts` added the three sites (Fresh Step, Horizn, Game Assistant) with auto-approve on and a daily schedule, every post already on each site (from its own post index) as a published change and draft, and a fresh teardown's brand for each. Northbound Visuals was paused and isn't in. Held drafts, old teardowns, tasks, page-speed and Search Console history are gone.

## What's switched off

- The client portal (`/portal`, `/api/portal`) answers 404: its sign-ins lived in Supabase. Remove `PORTAL_OFF` in `middleware.ts` to bring it back once it has somewhere to live.
- The free teardown no longer saves the lead or the report. The Web-ly site emails the lead to the inbox before it calls the teardown.
- The Vercel crons (`recheck`, `performance`) are gone from `vercel.json`: the cloud app has no data to work on. Run `sentinel.sh job recheck --live` or `job performance --live` on the Mac instead.
- The operator console still runs, locally against the files, as `SENTINEL_DEV_OPERATOR_ID` (the seeded sites belong to that id). On Vercel it has no data.

The one-off scripts (`run-content.ts`, `scan-keywords.ts`, `rewrite-posts.ts`, `rerender-posts.ts`) use the files too, but don't pull or push: run `git pull` in the data folder first and commit after. Posts from before the move are kept without their text (it's only on the site), so `rerender-posts.ts` and `rewrite-posts.ts` skip them rather than emptying them.

If a pull clashes (the data changed on GitHub and on the Mac), the run stops with `FAILED` and leaves the folder as it was; sort it out by hand in the data folder.
