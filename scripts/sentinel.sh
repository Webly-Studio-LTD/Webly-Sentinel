#!/bin/bash
# How Jarvis runs Sentinel: loads the environment, then hands over to
# scripts/sentinel.ts. Exit codes: 0 fine, 1 needs attention, 2 couldn't run.
set -uo pipefail
cd "$(dirname "$0")/.."

# System tools first: Homebrew git hangs reaching GitHub from the Jarvis account,
# which stalls every publish until it times out. Node still comes from Homebrew.
export PATH="/usr/bin:/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

if [ ! -x node_modules/.bin/tsx ]; then
  echo "Sentinel can't run: packages aren't installed, so the Mac job is down too. Run npm ci in webly-sentinel."
  exit 2
fi

set -a
source .env.local
set +a

exec node_modules/.bin/tsx scripts/sentinel.ts "$@"
