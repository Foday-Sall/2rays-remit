#!/usr/bin/env bash
# Builds the website on the server and serves it with Caddy, next to the backend. Safe to run again.
# backend/deploy/setup.sh rewrites the Caddyfile, so run this again after it.
set -euo pipefail
cd /opt/2rays/website
npm install --no-audit --no-fund --silent
npm run -s build
mkdir -p /var/www/2raysremit
cp -r dist/. /var/www/2raysremit/
printf '2raysremit.com, www.2raysremit.com {\n\troot * /var/www/2raysremit\n\tencode zstd gzip\n\tfile_server\n}\n' > /etc/caddy/2raysremit.caddy
grep -q 2raysremit.caddy /etc/caddy/Caddyfile || echo 'import /etc/caddy/2raysremit.caddy' >> /etc/caddy/Caddyfile
caddy validate --adapter caddyfile --config /etc/caddy/Caddyfile >/dev/null 2>&1
systemctl reload caddy
echo "Website ready."
