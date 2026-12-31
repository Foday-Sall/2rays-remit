#!/usr/bin/env bash
# Builds the dashboard on the server. Run with sudo. A failed build keeps the old one.
set -euo pipefail
cd "$(dirname "$0")/../admin"
[ package-lock.json -ot node_modules/.package-lock.json ] || npm ci --no-audit --no-fund --silent
rm -rf dist.new
# Held to a memory limit, so a build cannot starve the API.
systemd-run -q --wait --collect --unit=rays-adminbuild -p MemoryMax=900M -p Nice=15 -p RuntimeMaxSec=300 --working-directory="$PWD" \
  -E HOME=/root npx vite build --outDir dist.new
chmod -R a+rX dist.new
rm -rf dist.old
[ ! -d dist ] || mv dist dist.old
mv dist.new dist
rm -rf dist.old
echo "Dashboard ready."
