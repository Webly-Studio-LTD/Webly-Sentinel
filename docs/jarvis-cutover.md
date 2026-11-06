# Running Sentinel through Jarvis

Jarvis runs everything through `scripts/sentinel.sh`. Exit codes: 0 fine, 1 needs attention, 2 couldn't run. Treat 2 as an alert, and treat a morning check that never ran as one too.

| Text from James | Command | Changes anything? |
|---|---|---|
| Morning check | `health` (`--json` for detail) | No |
| "How's Horizn's SEO?" | `seo horizn` | No |
| "What's Sentinel done lately?" | `history <site>` | No |
| "Run a teardown on this site" | `teardown <domain>` | No, prints the report and saves nothing |
| Fact-check a post | `factcheck <site> <file.md>` | No |
| Clear posts stuck on approved | `retry <site>` | Pushes them to the site's main branch |
| Top up keywords | `job keywords` to preview, add `--live` | Adds keywords to any scheduled site under 5 |
| "Write three posts for Fresh Step" | `write "fresh step" --n=3` to preview, then add `--publish` | With `--publish`, posts go live |

`write --publish` always fact-checks. A post that fails, or can't be checked, stays a draft with no change row, so nothing can publish it. It's limited to the hourly cap that would otherwise trip the auto-pause. Daily posts (`job content`) are not fact-checked, which is the current behaviour until James decides otherwise.

"Published" in the database means pushed to the site's repo, not live. Fresh Step, Horizn and GameAssistant only go live when the Mac job deploys them, so `health` checks the latest post on the live site.

## What has to be true for Jarvis to publish

Found on 2026-11-06, when publishing stopped after 25 Oct:

- Each site ran out of keywords. The writer that was running didn't re-scan, and nothing alerted. `job keywords --live` fixes it; schedule it ahead of `job content`.
- The Jarvis account can't push `adminwebly-jpg/gameassistant-site` (private, not shared with it). Share it or move it to Webly-Studio-LTD.
- The Vercel CLI isn't logged in on the Jarvis account, so Jarvis can't deploy. Until it is, go-live depends on the Mac job.
- The Mac job looks stopped: the deploy markers date from 24 and 25 Oct, despite Horizn site commits on 3 Nov. Check it from the `home` account.
- Homebrew git hangs reaching GitHub from the Jarvis account, so `sentinel.sh` puts system tools first.

The fact-check is strict on Horizn: all three posts tried on 2026-11-06 were held, mainly for claims about how XP and scoring work that the site doesn't spell out. A held post uses up its keyword.

## Moving the schedule

Every `job` command is a dry run without `--live`. Move one job at a time. James approves each switch, and the old job stays on until its replacement has worked.

| Today | Jarvis replacement | Warning |
|---|---|---|
| Vercel `/api/cron/content`, 07:00 UTC | `job keywords --live`, then `job content --live` | Don't run both: posts would double up |
| Vercel `/api/cron/recheck`, 06:00 UTC | `job recheck --live` | |
| Vercel `/api/cron/performance`, Mondays 08:00 UTC | `job performance --live` | |
| Mac daily job | `scripts/auto-approve.sh`, unchanged | Needs `node_modules` and a logged-in Vercel CLI |
| `sentinel-seo-rules` routine | Run its prompt as a Jarvis job | Prompt is in `docs/superpowers/plans/2026-08-08-seo-intelligence-pipeline.md` |
| `sentinel-site-check` routine | Run its prompt as a Jarvis job | Same doc. Its paths predate the move to `/Users/Shared/Webly` |

A third `sentinel-content` routine is mentioned in `scripts/auto-approve.mjs`. Confirm what it does, and whether it's still on, before moving `job content`. Drafts landed around 07:12 to 07:20 and published around 07:30, one site at a time, which fits this routine plus the Mac job rather than the Vercel cron. Vercel's logs couldn't be read to confirm it.
