#!/bin/bash
# ALICE's 08:15 publish: approve and push the pending posts of every site with
# auto-approve on, then deploy the site folders that changed.
#
#   auto-approve.sh                           the real run
#   auto-approve.sh --dry-run <dir> <branch>  only the deploy checks for one site
#                                             folder: says whether it would deploy
#                                             it, deploys nothing (test/auto-approve.test.ts)
set -uo pipefail
cd "$(dirname "$0")/.."

# launchd starts with a bare PATH, so npm/node/vercel (Homebrew) aren't found without this.
# System git comes first: Homebrew git hangs reaching GitHub from ALICE's account
# (same as scripts/sentinel.sh), which stalls every push.
export PATH="/usr/bin:/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

# Sites whose Vercel project can't deploy from GitHub (private org repo on the
# Hobby plan) are deployed from this Mac instead, whenever the site folder's
# contents have changed since the last deploy from here. Keyed on the folder's
# git tree, so app commits elsewhere in the repo don't trigger a redeploy.
#
# Only the site's live branch, exactly as GitHub has it, is ever deployed (ALICE
# audit N95). A job may have left the folder on its own branch, or with commits
# or edits that were never merged; deploying that would put unchecked work live.
# So the folder must be on the live branch, level with GitHub's copy of it after
# a fetch, with nothing uncommitted in it. Otherwise the site is skipped and a
# FAILED line says why, which ALICE passes on to the founders.
deploy_from_mac() {
  local dir="$1" branch="$2" dry="${3:-}"
  local name="${dir#/Users/Shared/Webly/}"
  local on head remote dirty tree last

  on=$(git -C "$dir" symbolic-ref --quiet --short HEAD 2>/dev/null) || on="no branch"
  if [ "$on" != "$branch" ]; then
    echo "FAILED $name not deployed: the folder is on $on, not $branch"
    return 1
  fi
  if ! git -C "$dir" fetch --quiet origin "+refs/heads/$branch:refs/remotes/origin/$branch"; then
    echo "FAILED $name not deployed: couldn't fetch $branch from GitHub to check it's the same"
    return 1
  fi
  head=$(git -C "$dir" rev-parse HEAD) && remote=$(git -C "$dir" rev-parse "refs/remotes/origin/$branch") || {
    echo "FAILED $name not deployed: couldn't read its $branch commit"
    return 1
  }
  if [ "$head" != "$remote" ]; then
    echo "FAILED $name not deployed: its $branch (${head:0:7}) isn't the same as GitHub's (${remote:0:7})"
    return 1
  fi
  # Only this folder: it's what gets uploaded. Ignored files (.vercel, builds) don't count.
  dirty=$(git -C "$dir" status --porcelain -- .) || {
    echo "FAILED $name not deployed: couldn't check it for uncommitted changes"
    return 1
  }
  if [ -n "$dirty" ]; then
    echo "FAILED $name not deployed: it has changes that aren't committed"
    return 1
  fi

  tree=$(git -C "$dir" rev-parse HEAD:./) || return 1
  last=$(cat "$dir/.vercel/last-deployed-tree" 2>/dev/null || true)
  if [ "$tree" = "$last" ]; then
    echo "$name: already deployed at ${head:0:7}"
    return 0
  fi
  if [ -n "$dry" ]; then
    echo "$name: would deploy ${head:0:7}"
    return 0
  fi
  echo "$name: deploying ${head:0:7}"
  if (cd "$dir" && vercel deploy --prod --yes >/dev/null); then
    echo "$tree" > "$dir/.vercel/last-deployed-tree"
  else
    echo "FAILED $name: deploy failed"
    return 1
  fi
}

if [ "${1:-}" = "--dry-run" ]; then
  if [ $# -ne 3 ]; then
    echo "usage: auto-approve.sh --dry-run <site folder> <live branch>"
    exit 2
  fi
  deploy_from_mac "$2" "$3" dry
  exit $?
fi

if [ ! -x node_modules/.bin/tsx ]; then
  echo "FAILED Sentinel can't publish: packages aren't installed. Run npm ci in webly-sentinel."
  exit 2
fi

set -a
source .env.local
set +a

echo "=== $(date) ==="

# Approve and push the pending posts (and retry any that didn't push). Sentinel's
# data is files on GitHub now, so this no longer needs a local dev server.
node_modules/.bin/tsx scripts/sentinel.ts job publish --live
STATUS=$?

# Each folder with its live branch: the branch Sentinel pushes its posts to
# (git_branch in sentinel-data's sentinel_sites.json, "main" for all four) and
# GitHub's default branch for the repo. Kept here, not read from the data, so
# changing which branch goes live means changing this pinned script.
deploy_from_mac /Users/Shared/Webly/Horizn-Site/website main || STATUS=1
deploy_from_mac /Users/Shared/Webly/Fresh-Step main || STATUS=1
deploy_from_mac /Users/Shared/Webly/gameassistant-site main || STATUS=1
deploy_from_mac /Users/Shared/Webly/Webly-Studio-Site main || STATUS=1

exit "$STATUS"
