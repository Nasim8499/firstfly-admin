#!/usr/bin/env bash
# Production-style recovery: dependencies + dist + API on one port (4000).
# The API process also serves the built app, so http://localhost:4000 is the whole thing.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -d node_modules/express ] || [ ! -x node_modules/.bin/vite ]; then
  echo "→ installing dependencies…"
  npm install --no-audit --no-fund
fi

if [ ! -f dist/index.html ]; then
  echo "→ building app…"
  npm run build
fi

echo "→ serving app + API on http://0.0.0.0:4000"
exec node server/index.mjs
