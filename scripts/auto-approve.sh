#!/bin/bash
# ALICE's 08:15 publish: approve and push the pending posts of every site with
# auto-approve on, then deploy the site folders that changed.
set -uo pipefail
cd "$(dirname "$0")/.."

# launchd starts with a bare PATH, so npm/node/vercel (Homebrew) aren't found without this.
# System git comes first: Homebrew git hangs reaching GitHub from ALICE's account
# (same as scripts/sentinel.sh), which stalls every push.
export PATH="/usr/bin:/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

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

# Sites whose Vercel project can't deploy from GitHub (private org repo on the
# Hobby plan) are deployed from this Mac instead, whenever the site folder's
# contents have changed since the last deploy from here. Keyed on the folder's
# git tree, so app commits elsewhere in the repo don't trigger a redeploy.
deploy_from_mac() {
  local dir="$1"
  local head last
  head=$(git -C "$dir" rev-parse HEAD:./) || return 1
  last=$(cat "$dir/.vercel/last-deployed-tree" 2>/dev/null || true)
  if [ "$head" = "$last" ]; then
    echo "$dir: already deployed at ${head:0:7}"
    return 0
  fi
  echo "$dir: deploying ${head:0:7}"
  if (cd "$dir" && vercel deploy --prod --yes >/dev/null); then
    echo "$head" > "$dir/.vercel/last-deployed-tree"
  else
    echo "$dir: deploy FAILED"
    return 1
  fi
}

deploy_from_mac /Users/Shared/Webly/Horizn-Site/website || STATUS=1
deploy_from_mac /Users/Shared/Webly/Fresh-Step || STATUS=1
deploy_from_mac /Users/Shared/Webly/gameassistant-site || STATUS=1

exit "$STATUS"
