#!/usr/bin/env bash
# Levanta un Postgres 16 efímero, aplica stubs + migraciones + seed y corre las pruebas RLS.
# Solo para pruebas locales/CI: en Supabase se aplican las migraciones con `supabase db push`.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
PORT="${PGPORT_TEST:-55432}"
DATA="$(mktemp -d -t paymex-pg-XXXXXX)"

cleanup() {
  "${RUN[@]}" "$PGBIN/pg_ctl" -D "$DATA" -m fast stop >/dev/null 2>&1 || true
  case "$DATA" in /tmp/paymex-pg-*) rm -r "$DATA" ;; esac
}

if [ "$(id -u)" = "0" ]; then
  chown postgres "$DATA"
  RUN=(runuser -u postgres --)
else
  RUN=(env)
fi
trap cleanup EXIT

"${RUN[@]}" "$PGBIN/initdb" -D "$DATA" -A trust -U postgres >/dev/null
"${RUN[@]}" "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k /tmp" -l "$DATA/log" -w start >/dev/null
PSQL=(psql -h /tmp -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -d postgres)
"${PSQL[@]}" -f "$ROOT/supabase/tests/supabase-stubs.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do "${PSQL[@]}" -f "$f"; done
"${PSQL[@]}" -f "$ROOT/supabase/tests/grants.sql"
"${PSQL[@]}" -f "$ROOT/supabase/seed.sql"
"${PSQL[@]}" -f "$ROOT/supabase/tests/rls.test.sql"
