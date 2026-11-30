#!/usr/bin/env bash
# One-command recovery for this workspace.
# Snapshots keep source files but drop node_modules and running processes,
# so this reinstalls dependencies, then starts the API and the dev server.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -x node_modules/.bin/vite ] || [ ! -d node_modules/express ]; then
  echo "→ dependencies missing, installing…"
  npm install --no-audit --no-fund
fi

echo "→ starting API + realtime on :4000"
node server/index.mjs &
API_PID=$!
trap 'kill "$API_PID" 2>/dev/null || true' EXIT INT TERM

sleep 1
echo "→ starting First Fly on http://0.0.0.0:5173"
exec npm run dev
