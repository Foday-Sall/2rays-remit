#!/usr/bin/env bash
# Updates the tables and the API's database login. Safe to run again. Run it before each restart of the API.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run with sudo."; exit 1; }
cd "$(dirname "$0")/.."

ENV_FILE=/etc/2rays.env
OWNER_FILE=/etc/2rays-owner.env # only root reads this, the API never does
OWNER=tworays
APP_LOGIN=tworays_app
umask 077

url=$(sed -n 's/^DATABASE_URL=//p' $ENV_FILE)
if [ ! -f $OWNER_FILE ]; then
  case $url in "postgres://$OWNER:"*) echo "DATABASE_URL=$url" > $OWNER_FILE ;; *) echo "The owner's database address is missing."; exit 1 ;; esac
fi
(set -a; . $OWNER_FILE; set +a; npm run -s migrate)

as_admin() { sudo -u postgres psql -qX -v ON_ERROR_STOP=1 -d tworays "$@"; }
# On stdin, so the password does not show in the process list.
role() { { printf '%s\n' "\\set app $APP_LOGIN" "\\set owner $OWNER" "$@"; cat deploy/app-role.sql; } | as_admin; }
case $url in
  "postgres://$APP_LOGIN:"*) role ;;
  *)
    password=$(openssl rand -hex 32)
    role "\\set password $password"
    cp -p $ENV_FILE $ENV_FILE.new
    while IFS= read -r line || [ -n "$line" ]; do
      case $line in DATABASE_URL=*) line="DATABASE_URL=postgres://$APP_LOGIN:$password@${url#*@}" ;; esac
      printf '%s\n' "$line"
    done < $ENV_FILE > $ENV_FILE.new
    mv $ENV_FILE.new $ENV_FILE ;;
esac

# Keeps the time of every query. Turning it on restarts Postgres once.
# The slowest: select calls, mean_exec_time, query from pg_stat_statements order by total_exec_time desc limit 10;
loaded=$(as_admin -Atc "show shared_preload_libraries")
if [[ $loaded != *pg_stat_statements* ]]; then
  as_admin -c "alter system set shared_preload_libraries = ${loaded:+$loaded, }pg_stat_statements"
  systemctl restart postgresql
  for _ in $(seq 20); do as_admin -c "select 1" >/dev/null 2>&1 && break; sleep 1; done
fi
as_admin -c "create extension if not exists pg_stat_statements"
echo "Database ready"
