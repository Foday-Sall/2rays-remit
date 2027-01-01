#!/usr/bin/env bash
# Builds the web app on the server and puts it live, with the server settings for the web app and dashboard. Run with sudo. A failed build changes nothing.
set -euo pipefail
cd "$(dirname "$0")/../.."
SITE=/var/www/2rays-site
GOOGLE=$(sed -n 's/^GOOGLE_WEB_CLIENT_ID=//p' /etc/2rays.env | cut -d, -f1)
# Stripe's publishable key is public. It is kept beside the Android build.
STRIPE=${STRIPE_PUBLISHABLE_KEY:-$(grep -oE 'pk_(test|live)_\w+' .github/workflows/build-android.yml | head -1)}
[ package-lock.json -ot node_modules/.package-lock.json ] || npm ci --no-audit --no-fund --silent
rm -rf website/dist
mkdir -p website/dist
# Held to a memory limit, so a build cannot starve the API.
systemd-run -q --wait --collect --unit=rays-webbuild -p MemoryMax=1200M -p Nice=15 -p RuntimeMaxSec=600 --working-directory="$PWD" \
  -E HOME=/root -E CI=1 -E EXPO_NO_TELEMETRY=1 -E NODE_OPTIONS=--max-old-space-size=900 \
  -E EXPO_PUBLIC_API_URL=https://api.2raysremit.com -E EXPO_PUBLIC_STRIPE_KEY="$STRIPE" -E EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID="$GOOGLE" \
  bash -c 'npx expo export --clear --platform web --max-workers 1 --output-dir website/dist/login && node web/customer/routes.mjs'
rm -rf $SITE.new $SITE.old
cp -r website/dist $SITE.new
chmod -R a+rX $SITE.new
[ ! -d $SITE ] || mv $SITE $SITE.old
mv $SITE.new $SITE
rm -rf $SITE.old
mkdir -p /etc/caddy/sites
cp web/deploy/*.caddy /etc/caddy/sites/
grep -qF 'import /etc/caddy/sites/' /etc/caddy/Caddyfile || sed -i '1i import /etc/caddy/sites/*.caddy' /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1
systemctl reload caddy
echo "Web app ready."
