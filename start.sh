#!/bin/sh
# Opens the academy on this computer in personal mode. Needs Node.js 22.16 or newer.
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22.16 or newer is required: https://nodejs.org"
  exit 1
fi
[ -d node_modules/esbuild ] || npm ci
[ -f dist/index.html ] || npm run build
exec npm start
