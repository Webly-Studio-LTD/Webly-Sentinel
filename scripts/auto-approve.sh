#!/bin/bash
# Daily launchd entry point: boot a local Sentinel dev server just long enough
# to auto-approve any pending change on a site with auto-approve on, then stop
# it again. See scripts/auto-approve.mjs for why this has to run locally.
set -uo pipefail
cd "$(dirname "$0")/.."

# launchd starts with a bare PATH, so npm/node/vercel (Homebrew) aren't found without this.
# System git comes first: Homebrew git hangs reaching GitHub from ALICE's account
# (same as scripts/sentinel.sh), which stalls every push.
export PATH="/usr/bin:/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

set -a
source .env.local
set +a

PORT=3901
export SENTINEL_PORT="$PORT"

echo "=== $(date) ==="

SERVER_PID=""
cleanup() {
  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" 2>/dev/null
    wait "$SERVER_PID" 2>/dev/null
  fi
}
trap cleanup EXIT

npm run dev -- -p "$PORT" &
SERVER_PID=$!

ready=0
for _ in $(seq 1 30); do
  if curl -sf "http://localhost:$PORT/console" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done

if [ "$ready" -ne 1 ]; then
  echo "Sentinel dev server never came up on port $PORT — aborting."
  exit 1
fi

node scripts/auto-approve.mjs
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
