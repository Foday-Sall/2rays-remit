#!/usr/bin/env bash
# Installs or updates the backend on an Ubuntu server. Safe to run again.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run with sudo."; exit 1; }

APP=/opt/2rays
ENV_FILE=/etc/2rays.env
REPO=https://github.com/Foday-Sall/2rays-remit.git
# sslip.io gives the server's IP a name, so HTTPS works without a domain.
IP=$(curl -4 -fsS https://checkip.amazonaws.com)
# A server that is already set up keeps its domain.
SAVED=$(sed -n 's|^BETTER_AUTH_URL=https://||p' $ENV_FILE 2>/dev/null || true)
DOMAIN=${DOMAIN:-${SAVED:-${IP//./-}.sslip.io}}
secret() { openssl rand -hex 32; }

echo "== Packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq ca-certificates curl git openssl postgresql caddy >/dev/null
if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=18)?0:1)' 2>/dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi

echo "== Code"
id rays >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin rays
[ -d $APP/.git ] || git clone -q $REPO $APP
git config --global --add safe.directory $APP
git -C $APP pull -q --ff-only
(cd $APP/backend && npm ci --omit=dev --no-audit --no-fund --silent)

echo "== Database and settings"
systemctl enable -q --now postgresql
if [ ! -f $ENV_FILE ]; then
  DB_PASSWORD=$(secret)
  sudo -u postgres psql -qc "create role tworays login password '$DB_PASSWORD'" 2>/dev/null ||
    sudo -u postgres psql -qc "alter role tworays password '$DB_PASSWORD'"
  sudo -u postgres createdb -O tworays tworays 2>/dev/null || true
  # Random until the real keys are set, so nobody can guess them.
  umask 077
  cat > $ENV_FILE <<EOF
PORT=3000
DATABASE_URL=postgres://tworays:$DB_PASSWORD@localhost:5432/tworays
BETTER_AUTH_URL=https://$DOMAIN
BETTER_AUTH_SECRET=$(secret)
PIN_SECRET=$(secret)
STRIPE_SECRET_KEY=not_set_$(secret)
STRIPE_WEBHOOK_SECRET=not_set_$(secret)
WAYCHIT_API_KEY=not_set_$(secret)
TELEGRAM_WEBHOOK_SECRET=$(secret)
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
EOF
fi
# Better Auth's tables first, with the owner's login.
(set -a; . $ENV_FILE; [ ! -f /etc/2rays-owner.env ] || . /etc/2rays-owner.env; set +a; cd $APP/backend && npx --yes auth@1.7.31 migrate --config src/auth/auth.ts -y >/dev/null)
bash $APP/backend/deploy/database.sh

echo "== Service and HTTPS"
cat > /etc/systemd/system/2rays.service <<EOF
[Unit]
Description=2Rays backend
After=network.target postgresql.service
[Service]
User=rays
WorkingDirectory=$APP/backend
EnvironmentFile=$ENV_FILE
ExecStart=$(command -v node) src/server.ts
Restart=always
# Someone who breaks into the API still cannot change the server's files.
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectKernelLogs=true
ProtectControlGroups=true
ProtectClock=true
ProtectHostname=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX AF_NETLINK
RestrictNamespaces=true
RestrictSUIDSGID=true
RestrictRealtime=true
LockPersonality=true
CapabilityBoundingSet=
MemoryMax=900M
[Install]
WantedBy=multi-user.target
EOF
# The web app and dashboard sites are added by web/deploy/publish.sh, and old links are sent to them.
mkdir -p /etc/caddy/sites
printf 'import /etc/caddy/sites/*.caddy\n%s {\n\tencode zstd gzip\n\t@web path /login /login/* /app /app/* /legal /welcome\n\tredir @web https://2raysremit.com{uri}\n\t@admin path /admin /admin/*\n\tredir @admin https://admin.2raysremit.com{uri}\n\treverse_proxy 127.0.0.1:3000\n}\n' "$DOMAIN" > /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl enable -q 2rays caddy
systemctl restart 2rays caddy

# On stdin, so the token does not show in the process list.
telegram() { printf 'url = "https://api.telegram.org/bot%s/%s"\n' "$TOKEN" "$1" | curl -fsS -K - "${@:2}"; }
TOKEN=$(sed -n 's/^TELEGRAM_BOT_TOKEN=//p' $ENV_FILE)
if [ -z "$TOKEN" ] && ! { : </dev/tty; } 2>/dev/null; then
  echo "== Telegram skipped: run this command in the server's own terminal to paste the bot token."
elif [ -z "$TOKEN" ]; then
  echo "== Telegram (make a NEW bot with @BotFather)"
  read -rsp "Paste the bot token (hidden), then Enter: " TOKEN < /dev/tty; echo
  telegram getMe >/dev/null || { echo "That token did not work. Run the command again."; exit 1; }
  telegram deleteWebhook >/dev/null
  read -rp "Now open your bot in Telegram, send it /start, then press Enter here." _ < /dev/tty
  LAST=$(telegram getUpdates | node -e 'const u=JSON.parse(require("fs").readFileSync(0)).result.filter(x=>x.message).pop(); if(u) console.log(u.message.chat.id, u.message.from.username||u.message.from.first_name)')
  [ -n "$LAST" ] || { echo "No message found. Run the command again."; exit 1; }
  read -r CHAT_ID NAME <<< "$LAST"
  read -rp "Make $NAME (chat $CHAT_ID) the owner? [y/N] " OK < /dev/tty
  [ "$OK" = y ] || { echo "Stopped. Nothing saved."; exit 1; }
  sed -i "s|^TELEGRAM_BOT_TOKEN=.*|TELEGRAM_BOT_TOKEN=$TOKEN|; s|^TELEGRAM_CHAT_ID=.*|TELEGRAM_CHAT_ID=$CHAT_ID|" $ENV_FILE
  systemctl restart 2rays
fi

echo "== Checking https://$DOMAIN"
for i in $(seq 20); do curl -fsS "https://$DOMAIN/health" >/dev/null 2>&1 && break; sleep 3; done
curl -fsS "https://$DOMAIN/health" >/dev/null || { echo "HTTPS not reachable. Open ports 80 and 443 in the firewall, then run again."; exit 1; }
[ -n "$TOKEN" ] || { echo "Server is up: https://$DOMAIN"; exit 0; }
telegram setWebhook --data-urlencode "url=https://$DOMAIN/telegram/webhook" \
  --data-urlencode "secret_token=$(sed -n 's/^TELEGRAM_WEBHOOK_SECRET=//p' $ENV_FILE)" >/dev/null
echo "Done. Server: https://$DOMAIN  -  send /status to your bot."
